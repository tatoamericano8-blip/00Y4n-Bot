import 'dotenv/config';
import './utils/parcheColorEmbed.js';
import './utils/parcheFooterEmbed.js';
import { Client, Collection, GatewayIntentBits } from 'discord.js';
import { REST } from '@discordjs/rest';
import express from 'express';
import cron from 'node-cron';
import mongoose from 'mongoose';

import config from './config/application.js';
import { initializeDatabase, getFromDb } from './utils/database.js';
import { getGuildConfig } from './services/guildConfig.js';
import { getServerCounters, saveServerCounters, updateCounter } from './services/serverstatsService.js';
import { logger, startupLog, shutdownLog } from './utils/logger.js';
import { checkBirthdays } from './services/birthdayService.js';
import { checkGiveaways } from './services/giveawayService.js';
import { checkSorteosVencidos } from './utils/gestorSorteos.js';
import { limpiarOportunidadesReclamadasViejas } from './utils/gestorOportunidades.js';
import { loadCommands, registerCommands as registerSlashCommands } from './handlers/commandLoader.js';

import { lanzarOportunidadEconomica } from './utils/gestorOportunidades.js';
import { procesarMensajeRecordatorio } from './utils/gestorRecordatorios.js';
import { procesarCiudadanoDelDia } from './utils/ciudadanoDelDia.js';
import { avisarAltoComando } from './utils/alertaHC.js';
import { startBolsaTicker } from './utils/gestorBolsa.js';
import { iniciarLimpiezaTurnos } from './utils/gestorTurnos.js';
import { iniciarEntrenadorStaff } from './utils/entrenadorStaff.js';
import { E } from './config/emojis.js';

class TitanBot extends Client {
  constructor() {
    const intents = [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.GuildMessageReactions,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildModeration,
      GatewayIntentBits.GuildPresences,
    ].filter((x) => typeof x === 'number');

    super({
      intents,
      rest: { timeout: 20000 },
      failIfNotExists: false,
    });

    this.config = config;
    this.commands = new Collection();
    this.events = new Collection();
    this.buttons = new Collection();
    this.selectMenus = new Collection();
    this.modals = new Collection();
    this.cooldowns = new Collection();
    this.db = null;
    this.rest = new REST({ version: '10' }).setToken(config.bot.token);
  }

  async start() {
    try {
      startupLog('Starting TitanBot...');
      await new Promise(resolve => setTimeout(resolve, 1000));

      startupLog('Initializing PostgreSQL database...');
      const dbInstance = await initializeDatabase();
      this.db = dbInstance.db;

      const dbStatus = this.db.getStatus();
      if (dbStatus.isDegraded) {
        logger.warn('DATABASE RUNNING IN DEGRADED MODE');
      } else {
        startupLog(`✅ PostgreSQL Status: ${dbStatus.connectionType} (fully operational)`);
      }

      startupLog('Initializing MongoDB (Mongoose)...');
      const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
      if (mongoUri) {
        try {
          await mongoose.connect(mongoUri);
          startupLog('✅ MongoDB Atlas connected via Mongoose successfully');
        } catch (mongoErr) {
          logger.error('❌ Failed to connect to MongoDB Atlas:', mongoErr.message);
        }
      } else {
        logger.warn('⚠️ MONGO_URI missing. Mongoose features may fail.');
      }

      startupLog('Starting web server...');
      this.startWebServer();

      startupLog('Loading commands...');
      await loadCommands(this);
      startupLog(`Commands loaded: ${this.commands.size}`);

      startupLog('Loading handlers...');
      await this.loadHandlers();
      startupLog('Handlers loaded');

      startupLog('Logging into Discord...');
      if (!this.config.bot.token) {
        throw new Error('DISCORD_TOKEN/TOKEN vacío en variables de entorno de Render');
      }
      const tok = String(this.config.bot.token).trim().replace(/^[\'"]|[\'"]$/g, '');
      startupLog('Token presente (len=' + tok.length + ', prefix=' + tok.slice(0, 5) + '…)');

      this.on('debug', (msg) => {
        if (/Identifying|WebSocket|READY|Session|4014|4004|Gateway|Rate|429|blocked|Heartbeat|Connected|Destroy|Resume|Invalid/i.test(msg)) {
          logger.info('[discord-ws] ' + msg);
        }
      });
      this.on('error', (err) => logger.error('[discord-error] ' + (err?.message || err)));
      this.on('warn', (msg) => logger.warn('[discord-warn] ' + msg));

      let loggedIn = false;
      let attempt = 0;
      while (!loggedIn) {
        attempt += 1;
        try {
          startupLog('Login attempt ' + attempt + ' (sin preflight HTTP)...');
          await Promise.race([
            this.login(tok),
            new Promise((_, rej) =>
              setTimeout(() => rej(new Error('LOGIN_TIMEOUT_90s: gateway Discord no completó el login')), 90000)
            )
          ]);
          loggedIn = true;
          startupLog('Discord login successful');
        } catch (loginErr) {
          const msg = String(loginErr?.message || loginErr);
          logger.error('Login FAILED: ' + msg);
          try {
            this.destroy();
          } catch (_) {}
          let waitSec = 30;
          if (/LOGIN_TIMEOUT|timeout/i.test(msg)) waitSec = 45;
          else if (/429|rate|blocked/i.test(msg)) waitSec = 90;
          else if (/token|401|invalid/i.test(msg)) waitSec = 120;
          startupLog('Reintentando login en ' + waitSec + 's (proceso vivo, no reinicies Render)...');
          await new Promise(r => setTimeout(r, waitSec * 1000));
        }
      }

      startupLog('Registering slash commands (background, max 25s)...');
      const regPromise = this.registerCommands()
        .then(() => startupLog('Slash commands registration complete'))
        .catch((e) => logger.error('Slash register error: ' + (e?.message || e)));
      try {
        await Promise.race([
          regPromise,
          new Promise((resolve) => setTimeout(() => {
            startupLog('Slash register aún en curso / lento — sigo arranque (comandos ya cargados en memoria)');
            resolve();
          }, 25000))
        ]);
      } catch (_) {}

      try {
        const st = this.db?.getStatus?.();
        if (st?.isDegraded) {
          await avisarAltoComando(
            this,
            'Base de datos en modo degradado',
            'MongoDB no esta plenamente operativo. El bot sigue en linea pero puede perder datos. Revisa MongoDB Atlas.'
          );
        }
        if (mongoose.connection.readyState !== 1) {
          await avisarAltoComando(
            this,
            'MongoDB (Mongoose) desconectado',
            'mongoose.connection.readyState != 1 tras el arranque. Sesiones/staff pueden fallar.'
          );
        }
      } catch (_) {}

      const databaseMode = dbStatus.isDegraded
        ? 'Optional in-memory mode (data resets after restart)'
        : 'Connected (persistent data enabled)';
      const handlerSummary = `${this.buttons.size} buttons, ${this.selectMenus.size} menus, ${this.modals.size} modals`;
      startupLog(
        `ONLINE ${E.tilde || '✅'} | ${this.commands.size} commands loaded | ${handlerSummary} | Database: ${databaseMode}`
      );

      this.setupCronJobs();
      this.setupOportunidades();
      this.setupRecordatorioEstado();
      this.setupCiudadanoDelDia();
      try {
        startBolsaTicker(this);
        startupLog('✅ 00Y4n Bolsa de Valores iniciada (precios cada 5 min).');
      } catch (e) {
        logger.error('[bolsa] No se pudo iniciar ticker:', e);
      }
      try {
        iniciarLimpiezaTurnos(this);
        startupLog('✅ Cierre automático de turnos policiales iniciado (6 h).');
      } catch (e) {
        logger.error('[turno] No se pudo iniciar limpieza:', e);
      }
      try {
        iniciarEntrenadorStaff(this);
        startupLog('✅ Entrenador de staff en sesión iniciado.');
      } catch (e) {
        logger.error('[entrenador] No se pudo iniciar:', e);
      }
    } catch (error) {
      logger.error('Failed to start bot:', error);
      startupLog('Proceso en modo espera (web server activo). Discord offline temporalmente.');
      setTimeout(() => {
        startupLog('Reintentando arranque en 10 min...');
        this.start().catch(e => logger.error(e));
      }, 10 * 60 * 1000);
    }
  }

  startWebServer() {
    const app = express();
    const configuredPort = Number(this.config.api?.port || process.env.PORT || 3000);
    const maxPortRetryAttempts = Number(process.env.PORT_RETRY_ATTEMPTS || 5);
    const host = process.env.WEB_HOST || '0.0.0.0';
    const corsOrigin = this.config.api?.cors?.origin || '*';

    app.use((req, res, next) => {
      const allowedOrigins = Array.isArray(corsOrigin) ? corsOrigin : [corsOrigin];
      const origin = req.headers.origin;
      if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        res.header('Access-Control-Allow-Origin', origin || '*');
      }
      res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') return res.sendStatus(200);
      next();
    });

    app.get('/health', (req, res) => {
      const dbStatus = this.db?.getStatus?.() || { isDegraded: 'unknown' };
      res.status(200).json({
        status: 'healthy',
        online: this.isReady?.() || false,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        database: {
          connected: dbStatus.connectionType !== 'none',
          degraded: dbStatus.isDegraded,
          type: dbStatus.connectionType
        },
        mongoose: { connected: mongoose.connection.readyState === 1 }
      });
    });

    app.get('/ready', (req, res) => {
      if (this.isReady?.()) return res.status(200).json({ ready: true });
      res.status(503).json({ ready: false, reason: 'Bot not Ready' });
    });

    app.get('/', (req, res) => {
      res.status(200).json({
        message: 'TitanBot System Online',
        version: '2.0.0',
        discordReady: this.isReady?.() || false,
        timestamp: new Date().toISOString()
      });
    });

    const startServer = (port, attempt = 0) => {
      let hasStartedListening = false;
      const server = app.listen(port, host, () => {
        hasStartedListening = true;
        this.webServer = server;
        startupLog(`✅ Web Server running on ${host}:${port}`);
      });

      server.on('error', (error) => {
        const errorCode = error?.code || 'UNKNOWN_ERROR';
        if (!hasStartedListening && errorCode === 'EADDRINUSE' && attempt < maxPortRetryAttempts) {
          setTimeout(() => startServer(port + 1, attempt + 1), 250);
          return;
        }
        logger.error(`❌ Web server error on port ${port}: ${error?.message}`);
        if (!hasStartedListening) process.exit(1);
      });
    };

    startServer(configuredPort, 0);
  }

  setupCronJobs() {
    cron.schedule('0 6 * * *', () => checkBirthdays(this));
    cron.schedule('* * * * *', () => checkGiveaways(this));
    cron.schedule('* * * * *', () => checkSorteosVencidos(this));
    cron.schedule('*/5 * * * *', () => limpiarOportunidadesReclamadasViejas(this));
    cron.schedule('*/15 * * * *', () => this.updateAllCounters());
  }

  setupOportunidades() {
    const CANAL_GENERAL_ID = '1451939726230683753';
    const MIN_MIN = 60;
    const MAX_MIN = 180;
    const programarSiguiente = async (esPrimera = false) => {
      let minutos = Math.floor(Math.random() * (MAX_MIN - MIN_MIN + 1)) + MIN_MIN;
      if (esPrimera) {
        try {
          const last = Number(await getFromDb('oportunidad:lastLaunch', 0)) || 0;
          const haceMin = last ? (Date.now() - last) / 60000 : 9999;
          if (haceMin >= MAX_MIN) {
            minutos = Math.floor(Math.random() * (12 - 3 + 1)) + 3;
            startupLog(`[oportunidad] Última hace ${Math.floor(haceMin)} min → próxima en ~${minutos} min.`);
          } else {
            const restante = Math.max(5, Math.ceil(MAX_MIN - haceMin));
            minutos = Math.min(restante, MAX_MIN);
            startupLog(`[oportunidad] Última hace ${Math.floor(haceMin)} min → próxima en ~${minutos} min.`);
          }
        } catch (_) {
          minutos = Math.floor(Math.random() * (15 - 5 + 1)) + 5;
          startupLog(`[oportunidad] Sin historial → primera en ~${minutos} min.`);
        }
      } else {
        startupLog(`[oportunidad] Próxima programada en ~${minutos} min.`);
      }
      setTimeout(async () => {
        try {
          await lanzarOportunidadEconomica(this, CANAL_GENERAL_ID);
        } catch (e) {
          logger.error('[oportunidad] Falló el envío programado:', e);
        }
        programarSiguiente(false);
      }, minutos * 60 * 1000);
    };
    programarSiguiente(true);
    startupLog('✅ Sistema de Oportunidades Económicas iniciado.');
  }

  setupRecordatorioEstado() {
    this.on('messageCreate', (message) => {
      procesarMensajeRecordatorio(message);
    });
    startupLog('✅ Sistema de Recordatorio de Estado (/00Y4n) por conteo de mensajes iniciado.');
  }

  setupCiudadanoDelDia() {
    cron.schedule('0 0 * * *', () => {
      procesarCiudadanoDelDia(this);
    });
    startupLog('✅ Sistema de Ciudadano del Día iniciado (programado diariamente a las 00:00 hs).');
  }

  async updateAllCounters() {
    if (!this.db) return;
    for (const [guildId, guild] of this.guilds.cache) {
      try {
        const counters = await getServerCounters(this, guildId);
        const validCounters = [];
        for (const counter of counters) {
          if (counter && counter.type && counter.channelId && counter.enabled !== false) {
            const channel = guild.channels.cache.get(counter.channelId);
            if (channel) {
              validCounters.push(counter);
              await updateCounter(this, guild, counter);
            }
          }
        }
        if (validCounters.length !== counters.length) {
          await saveServerCounters(this, guildId, validCounters);
        }
      } catch (error) {
        logger.error(`Error updating counters for guild ${guildId}:`, error);
      }
    }
  }

  async loadHandlers() {
    const handlers = [
      { path: 'events', type: 'default', required: true },
      { path: 'interactions', type: 'default', required: true }
    ];
    for (const handler of handlers) {
      try {
        const module = await import(`./handlers/${handler.path}.js`);
        const loaderFn = handler.type.startsWith('named:')
          ? module[handler.type.split(':')[1]]
          : module.default;
        if (typeof loaderFn === 'function') {
          await loaderFn(this);
          logger.info(`✅ Loaded ${handler.path}`);
        } else {
          throw new Error(`Invalid loader export from ${handler.path}`);
        }
      } catch (error) {
        if (handler.required) {
          logger.error(`❌ Failed to load required handler ${handler.path}:`, error.message);
          throw error;
        }
      }
    }
  }

  async registerCommands() {
    try {
      const guildIds = new Set();
      if (this.config?.bot?.guildId) {
        guildIds.add(String(this.config.bot.guildId));
      }
      if (process.env.EXTRA_GUILD_IDS) {
        for (const id of String(process.env.EXTRA_GUILD_IDS).split(/[,\s]+/)) {
          if (id && /^\d{17,20}$/.test(id)) guildIds.add(id);
        }
      }
      for (const id of this.guilds.cache.keys()) {
        guildIds.add(String(id));
      }

      if (guildIds.size === 0) {
        logger.warn('No guild IDs para registrar slash commands');
        return;
      }

      for (const gid of guildIds) {
        try {
          await registerSlashCommands(this, gid);
        } catch (err) {
          logger.error(`Error registering commands for guild ${gid}:`, err);
        }
      }
    } catch (error) {
      logger.error('Error registering commands:', error);
      try {
        await avisarAltoComando(
          this,
          'Fallo al registrar comandos slash',
          String(error?.message || error).slice(0, 1500)
        );
      } catch (_) {}
    }
  }

  async shutdown(reason = 'UNKNOWN') {
    shutdownLog(`Bot is shutting down (${reason})...`);
    try {
      cron.getTasks().forEach(task => task.stop());
      if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
      }
      if (this.isReady()) {
        try { this.destroy(); } catch (_) {}
      }
      process.exit(0);
    } catch (error) {
      logger.error('Error during graceful shutdown:', error);
      process.exit(1);
    }
  }
}

try {
  const bot = new TitanBot();
  process.on('SIGTERM', () => bot.shutdown('SIGTERM'));
  process.on('SIGINT', () => bot.shutdown('SIGINT'));
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    try {
      avisarAltoComando(bot, 'Error critico (uncaughtException)', String(error?.stack || error).slice(0, 1800));
    } catch (_) {}
  });
  process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  });
  bot.start();
} catch (error) {
  logger.error('Fatal error during bot startup:', error);
}

export default TitanBot;
