import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  ComponentType,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} from 'discord.js';
import {
  obtenerSaldo,
  restarSaldoExacto,
  agregarSaldo
} from '../../../utils/gestorEconomia.js';
import { E } from '../../../config/emojis.js';
import { PRIMARIO } from '../../../utils/colores.js';

const MIN_APUESTA = 100;
const MAX_APUESTA = 100_000;

const JUEGOS = new Set([
  'dados',
  'cartas',
  'alto-bajo',
  'penal',
  'carrera',
  'tateti',
  'ppt',
  'palabra'
]);

const PALABRAS = [
  'CALLE', 'MULTA', 'COCHE', 'PLAYA', 'NORTE', 'POSTE', 'FICHA', 'TURNO',
  'RADIO', 'BANCO', 'NOCHE', 'COSTA', 'BARCO', 'CASCO', 'ARMAS', 'PLAZA',
  'RUEDA', 'MOTOR', 'FRENO', 'DISCO', 'CIVIL', 'RAMPA', 'FAROL', 'OESTE',
  'CAJON', 'PATIO', 'TECHO', 'LLAVE', 'NAFTA', 'CALOR', 'RADAR', 'CINTA'
];

const AUTOS_CARRERA = ['Civic', 'Mustang', 'Wrangler', 'Supra'];
const LADOS = [
  { id: 'izquierda', label: 'Izquierda' },
  { id: 'centro', label: 'Centro' },
  { id: 'derecha', label: 'Derecha' }
];
const MANOS = [
  { id: 'piedra', label: 'Piedra' },
  { id: 'papel', label: 'Papel' },
  { id: 'tijera', label: 'Tijera' }
];

const LINEAS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function fmt$(n) {
  return `$${Number(n).toLocaleString('es-AR')}`;
}

function parseApuesta(raw, saldo) {
  const t = String(raw || '').trim().toLowerCase();
  if (t === 'all' || t === 'todo' || t === 'max') {
    return Math.min(Math.max(0, Math.floor(saldo)), MAX_APUESTA);
  }
  const n = Number(String(t).replace(/[$,\s]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.floor(n);
}

function idPartida(userId) {
  return `${String(userId).slice(-6)}_${Date.now().toString(36)}`;
}

function d6() {
  return 1 + Math.floor(Math.random() * 6);
}

function carta() {
  const n = 1 + Math.floor(Math.random() * 13);
  const label = n === 1 ? 'A' : n === 11 ? 'J' : n === 12 ? 'Q' : n === 13 ? 'K' : String(n);
  const palos = [
    { nombre: 'corazones', rojo: true },
    { nombre: 'diamantes', rojo: true },
    { nombre: 'picas', rojo: false },
    { nombre: 'tréboles', rojo: false }
  ];
  const palo = palos[Math.floor(Math.random() * palos.length)];
  return { n, label, palo: palo.nombre, rojo: palo.rojo };
}

function normalizar(s) {
  return String(s || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z]/g, '');
}

function marcar(guess, word) {
  const res = Array(5).fill('.');
  const pool = word.split('');
  for (let i = 0; i < 5; i++) {
    if (guess[i] === word[i]) {
      res[i] = '=';
      pool[i] = null;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === '=') continue;
    const j = pool.indexOf(guess[i]);
    if (j !== -1) {
      res[i] = '~';
      pool[j] = null;
    }
  }
  return res.join(' ');
}

function ganador(b) {
  for (const [a, c, d] of LINEAS) {
    if (b[a] && b[a] === b[c] && b[c] === b[d]) return b[a];
  }
  if (b.every(Boolean)) return 'empate';
  return null;
}

function jugadaBot(b) {
  const vacios = [];
  for (let i = 0; i < 9; i++) if (!b[i]) vacios.push(i);
  if (!vacios.length) return null;
  const prueba = (marca) => {
    for (const i of vacios) {
      b[i] = marca;
      const g = ganador(b);
      b[i] = null;
      if (g === marca) return i;
    }
    return null;
  };
  const gana = prueba('O');
  if (gana != null) return gana;
  const tapa = prueba('X');
  if (tapa != null) return tapa;
  if (!b[4]) return 4;
  const esquinas = [0, 2, 6, 8].filter((i) => !b[i]);
  if (esquinas.length) return esquinas[Math.floor(Math.random() * esquinas.length)];
  return vacios[Math.floor(Math.random() * vacios.length)];
}

function manoVs(mia, suya) {
  if (mia === suya) return 0;
  if (
    (mia === 'piedra' && suya === 'tijera') ||
    (mia === 'papel' && suya === 'piedra') ||
    (mia === 'tijera' && suya === 'papel')
  ) return 1;
  return -1;
}

function cruz(texto) {
  return `${E.cruz || '❌'} ${texto}`;
}

function embed(titulo, texto, color, footer) {
  const e = new EmbedBuilder()
    .setColor(color || PRIMARIO)
    .setTitle(titulo)
    .setDescription(texto)
    .setTimestamp();
  if (footer) e.setFooter({ text: footer });
  return e;
}

function fila(id, opciones, prefijo) {
  return new ActionRowBuilder().addComponents(
    ...opciones.map((op) =>
      new ButtonBuilder()
        .setCustomId(`${prefijo}:${id}:${op.id}`)
        .setLabel(op.label)
        .setStyle(ButtonStyle.Secondary)
    )
  );
}

function filaOff(opciones) {
  return new ActionRowBuilder().addComponents(
    ...opciones.map((op, i) =>
      new ButtonBuilder()
        .setCustomId(`juego_off:${i}:${op.id}`.slice(0, 90))
        .setLabel(op.label)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true)
    )
  );
}

async function efimero(interaction, content) {
  const payload = { content, flags: MessageFlags.Ephemeral };
  if (interaction.replied || interaction.deferred) {
    return interaction.followUp(payload).catch(() => null);
  }
  return interaction.reply(payload).catch(() => null);
}

async function cobrar(interaction, userId, motivo) {
  const saldo = await obtenerSaldo(userId);
  const apuesta = parseApuesta(interaction.options.getString('cantidad'), saldo);
  if (apuesta == null) {
    await efimero(interaction, cruz('Cantidad inválida. Usá un número o `all`.'));
    return null;
  }
  if (apuesta < MIN_APUESTA) {
    await efimero(interaction, cruz(`La apuesta mínima es **${fmt$(MIN_APUESTA)}**.`));
    return null;
  }
  if (apuesta > MAX_APUESTA) {
    await efimero(interaction, cruz(`La apuesta máxima es **${fmt$(MAX_APUESTA)}**.`));
    return null;
  }
  if (saldo < apuesta) {
    await efimero(interaction, cruz(`Saldo insuficiente. Tenés **${fmt$(saldo)}**.`));
    return null;
  }
  const cobro = await restarSaldoExacto(userId, apuesta, { tipo: 'EGRESO', motivo });
  if (!cobro.ok) {
    await efimero(interaction, cruz(`No se pudo debitar. Saldo: **${fmt$(cobro.saldo)}**.`));
    return null;
  }
  return apuesta;
}

async function reembolsar(userId, apuesta, motivo) {
  if (!apuesta) return;
  try {
    await agregarSaldo(userId, apuesta, { tipo: 'INGRESO', motivo });
  } catch {
    /* ignore */
  }
}

function esperarClick(msg, prefijo, userId, tiempo) {
  return new Promise((resolve) => {
    const col = msg.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: tiempo,
      filter: (i) => i.customId === prefijo || i.customId.startsWith(`${prefijo}:`)
    });
    let listo = false;
    col.on('collect', async (i) => {
      if (i.user.id !== userId) {
        await i.reply({
          content: cruz('Solo quien empezó la partida puede jugar.'),
          flags: MessageFlags.Ephemeral
        }).catch(() => null);
        return;
      }
      if (listo) return;
      listo = true;
      col.stop('ok');
      resolve(i);
    });
    col.on('end', (collected, reason) => {
      if (reason !== 'ok' && !listo) resolve(null);
    });
  });
}

async function juegoDeBotones({
  interaction,
  userId,
  hooks,
  titulo,
  descripcion,
  footer,
  opciones,
  prefijo,
  apuesta,
  motivo,
  resolver
}) {
  if (!hooks.tomar(userId)) {
    if (apuesta) await reembolsar(userId, apuesta, `${motivo} — partida ocupada`);
    return efimero(interaction, `${E.lock || '🔒'} Ya tenés una partida abierta. Terminala antes de jugar otra.`);
  }

  const pid = idPartida(userId);
  let msg;
  try {
    msg = await interaction.reply({
      embeds: [embed(titulo, descripcion, PRIMARIO, footer)],
      components: [fila(pid, opciones, prefijo)],
      fetchReply: true
    });
  } catch {
    await reembolsar(userId, apuesta, `${motivo} — error al enviar`);
    hooks.liberar(userId);
    return efimero(interaction, cruz(`No se pudo abrir el juego.${apuesta ? ` Se reembolsó **${fmt$(apuesta)}**.` : ''}`));
  }

  const click = await esperarClick(msg, `${prefijo}:${pid}`, userId, 60_000);
  if (!click) {
    await reembolsar(userId, apuesta, `${motivo} — tiempo, reembolso ${apuesta ? fmt$(apuesta) : ''}`);
    const saldo = apuesta ? await obtenerSaldo(userId) : null;
    const texto = apuesta
      ? `No elegiste a tiempo. Se devolvió **${fmt$(apuesta)}**.\n**Saldo:** ${fmt$(saldo)}`
      : 'Se cortó. No pasaba nada, esto no mueve plata.';
    await msg.edit({
      embeds: [embed(titulo, texto, PRIMARIO, footer)],
      components: [filaOff(opciones)]
    }).catch(() => null);
    hooks.liberar(userId);
    hooks.cooldown(userId);
    return;
  }

  const eleccion = click.customId.split(':').pop();
  const res = resolver(eleccion);
  let saldo = null;
  if (res.credito > 0) {
    saldo = await agregarSaldo(userId, res.credito, { tipo: 'INGRESO', motivo: res.motivo });
  } else if (apuesta) {
    saldo = await obtenerSaldo(userId);
  }
  const plata = apuesta ? `\n${res.linea}\n**Saldo:** ${fmt$(saldo)}` : `\n${res.linea}`;
  try {
    await click.update({
      embeds: [embed(titulo, `${res.cuerpo}${plata}`, res.color, footer)],
      components: [filaOff(opciones)]
    });
  } catch {
    await msg.edit({
      embeds: [embed(titulo, `${res.cuerpo}${plata}`, res.color, footer)],
      components: [filaOff(opciones)]
    }).catch(() => null);
  }
  hooks.liberar(userId);
  hooks.cooldown(userId);
}

async function jugarDados(interaction, userId, hooks) {
  const apuesta = await cobrar(interaction, userId, 'Juego dados');
  if (apuesta == null) return;
  const vos = [d6(), d6()];
  const casa = [d6(), d6()];
  const sv = vos[0] + vos[1];
  const sc = casa[0] + casa[1];
  const cuerpo = `Vos: **${vos[0]} + ${vos[1]} = ${sv}**\nLa casa: **${casa[0]} + ${casa[1]} = ${sc}**`;
  let color = PRIMARIO;
  let linea;
  let credito = 0;
  let motivo = 'Juego dados';
  if (sv > sc) {
    credito = apuesta * 2;
    linea = `Le ganaste a la casa.\nGanaste **${fmt$(apuesta)}**.`;
    color = '#57F287';
    motivo = `Juego dados ganó ${fmt$(apuesta)}`;
  } else if (sv === sc) {
    credito = apuesta;
    linea = `Empate. Se devolvió **${fmt$(apuesta)}**.`;
    motivo = `Juego dados empate, devolución ${fmt$(apuesta)}`;
  } else {
    linea = `La casa sacó más.\nPerdiste **${fmt$(apuesta)}**.`;
    color = '#ED4245';
  }
  const saldo = credito
    ? await agregarSaldo(userId, credito, { tipo: 'INGRESO', motivo })
    : await obtenerSaldo(userId);
  hooks.cooldown(userId);
  return interaction.reply({
    embeds: [embed(
      'Dados',
      `${cuerpo}\n${linea}\n**Saldo:** ${fmt$(saldo)}`,
      color,
      'Más alto que la casa paga x2. Empate devuelve la apuesta.'
    )]
  });
}

async function jugarCartas(interaction, userId, hooks) {
  const apuesta = await cobrar(interaction, userId, 'Juego rojo o negro');
  if (apuesta == null) return;
  const c = carta();
  return juegoDeBotones({
    interaction,
    userId,
    hooks,
    titulo: 'Rojo o negro',
    descripcion: `Apuesta **${fmt$(apuesta)}**. La carta está dada vuelta.`,
    footer: 'Rojo o negro, mitad y mitad. Si acertás, x2. No hay cero.',
    opciones: [
      { id: 'rojo', label: 'Rojo' },
      { id: 'negro', label: 'Negro' }
    ],
    prefijo: 'juego_color',
    apuesta,
    motivo: 'Juego rojo o negro',
    resolver: (eleccion) => {
      const colorCarta = c.rojo ? 'rojo' : 'negro';
      const cuerpo = `Salió el **${c.label}** de ${c.palo}. Es **${colorCarta}**. Elegiste **${eleccion}**.`;
      if (eleccion === colorCarta) {
        return {
          cuerpo,
          linea: `Ganaste **${fmt$(apuesta)}**.`,
          color: '#57F287',
          credito: apuesta * 2,
          motivo: `Juego rojo o negro ganó ${fmt$(apuesta)}`
        };
      }
      return {
        cuerpo,
        linea: `Perdiste **${fmt$(apuesta)}**.`,
        color: '#ED4245',
        credito: 0,
        motivo: ''
      };
    }
  });
}

async function jugarAltoBajo(interaction, userId, hooks) {
  const apuesta = await cobrar(interaction, userId, 'Juego alto o bajo');
  if (apuesta == null) return;
  const primera = carta();
  const segunda = carta();
  return juegoDeBotones({
    interaction,
    userId,
    hooks,
    titulo: 'Alto o bajo',
    descripcion: `La primera carta es **${primera.label}**.\nApuesta **${fmt$(apuesta)}**. ¿La que sigue es más alta o más baja?`,
    footer: 'El as es la más baja y la K la más alta. Si sale la misma, se devuelve.',
    opciones: [
      { id: 'alto', label: 'Más alta' },
      { id: 'bajo', label: 'Más baja' }
    ],
    prefijo: 'juego_alto',
    apuesta,
    motivo: 'Juego alto o bajo',
    resolver: (eleccion) => {
      const cuerpo = `Primera: **${primera.label}**. Segunda: **${segunda.label}**.`;
      if (segunda.n === primera.n) {
        return {
          cuerpo,
          linea: `Iguales. Se devolvió **${fmt$(apuesta)}**.`,
          color: PRIMARIO,
          credito: apuesta,
          motivo: `Juego alto o bajo empate, devolución ${fmt$(apuesta)}`
        };
      }
      const subio = segunda.n > primera.n;
      const acerto = (eleccion === 'alto' && subio) || (eleccion === 'bajo' && !subio);
      if (acerto) {
        return {
          cuerpo,
          linea: `Ganaste **${fmt$(apuesta)}**.`,
          color: '#57F287',
          credito: apuesta * 2,
          motivo: `Juego alto o bajo ganó ${fmt$(apuesta)}`
        };
      }
      return {
        cuerpo,
        linea: `Perdiste **${fmt$(apuesta)}**.`,
        color: '#ED4245',
        credito: 0,
        motivo: ''
      };
    }
  });
}

async function jugarPenal(interaction, userId, hooks) {
  const apuesta = await cobrar(interaction, userId, 'Juego penal');
  if (apuesta == null) return;
  const arquero = LADOS[Math.floor(Math.random() * LADOS.length)].id;
  const extra = Math.floor(apuesta / 2);
  return juegoDeBotones({
    interaction,
    userId,
    hooks,
    titulo: 'Penal',
    descripcion: `Apuesta **${fmt$(apuesta)}**. El arquero todavía no se movió.`,
    footer: 'Tres lados. Si metés el gol, ganás la mitad de lo apostado.',
    opciones: LADOS,
    prefijo: 'juego_penal',
    apuesta,
    motivo: 'Juego penal',
    resolver: (eleccion) => {
      const nombre = (id) => LADOS.find((l) => l.id === id)?.label?.toLowerCase() || id;
      const cuerpo = `Tiraste a la **${nombre(eleccion)}**. El arquero fue a la **${nombre(arquero)}**.`;
      if (eleccion !== arquero) {
        return {
          cuerpo: `${cuerpo}\nGol.`,
          linea: `Ganaste **${fmt$(extra)}**.`,
          color: '#57F287',
          credito: apuesta + extra,
          motivo: `Juego penal gol ${fmt$(extra)}`
        };
      }
      return {
        cuerpo: `${cuerpo}\nAtajada.`,
        linea: `Perdiste **${fmt$(apuesta)}**.`,
        color: '#ED4245',
        credito: 0,
        motivo: ''
      };
    }
  });
}

function correr() {
  const filaCarrera = AUTOS_CARRERA.map((nombre) => ({
    nombre,
    metros: 4 + Math.floor(Math.random() * 8)
  }));
  let guard = 0;
  while (guard++ < 6) {
    const max = Math.max(...filaCarrera.map((x) => x.metros));
    const punteros = filaCarrera.filter((x) => x.metros === max);
    if (punteros.length === 1) break;
    const uno = punteros[Math.floor(Math.random() * punteros.length)];
    uno.metros += 1;
  }
  filaCarrera.sort((a, b) => b.metros - a.metros);
  return filaCarrera;
}

async function jugarCarrera(interaction, userId, hooks) {
  const apuesta = await cobrar(interaction, userId, 'Juego carrera');
  if (apuesta == null) return;
  return juegoDeBotones({
    interaction,
    userId,
    hooks,
    titulo: 'Carrera',
    descripcion: `Apuesta **${fmt$(apuesta)}**. Elegí un auto. Salen los cuatro juntos.`,
    footer: 'Son cuatro. Si llega el tuyo, paga x3.',
    opciones: AUTOS_CARRERA.map((nombre) => ({ id: nombre, label: nombre })),
    prefijo: 'juego_carrera',
    apuesta,
    motivo: 'Juego carrera',
    resolver: (eleccion) => {
      const orden = correr();
      const texto = orden
        .map((a, i) => `**${i + 1}.** ${a.nombre}  ${'·'.repeat(Math.min(12, a.metros))}●`)
        .join('\n');
      const gano = orden[0].nombre === eleccion;
      if (gano) {
        return {
          cuerpo: `${texto}\n\nLlegó primero el **${orden[0].nombre}**. Ibas en ese.`,
          linea: `Ganaste **${fmt$(apuesta * 3)}** (x3).`,
          color: '#57F287',
          credito: apuesta * 3,
          motivo: `Juego carrera ganó ${fmt$(apuesta * 3)}`
        };
      }
      return {
        cuerpo: `${texto}\n\nLlegó primero el **${orden[0].nombre}**. Ibas en el **${eleccion}**.`,
        linea: `Perdiste **${fmt$(apuesta)}**.`,
        color: '#ED4245',
        credito: 0,
        motivo: ''
      };
    }
  });
}

function tableroRows(pid, board, cerrado) {
  const rows = [];
  for (let r = 0; r < 3; r++) {
    const row = new ActionRowBuilder();
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      const v = board[i];
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`juego_tt:${pid}:${i}`)
          .setLabel(v || '·')
          .setStyle(v === 'X' ? ButtonStyle.Primary : v === 'O' ? ButtonStyle.Danger : ButtonStyle.Secondary)
          .setDisabled(cerrado || Boolean(v))
      );
    }
    rows.push(row);
  }
  return rows;
}

async function jugarTateti(interaction, userId, hooks) {
  if (!hooks.tomar(userId)) {
    return efimero(interaction, `${E.lock || '🔒'} Ya tenés una partida abierta. Terminala antes de jugar otra.`);
  }
  const pid = idPartida(userId);
  const board = Array(9).fill(null);
  const titulo = 'Ta-te-ti';
  const footer = 'Vos sos X. Esto no mueve plata.';
  let msg;
  try {
    msg = await interaction.reply({
      embeds: [embed(titulo, 'Tu turno.', PRIMARIO, footer)],
      components: tableroRows(pid, board, false),
      fetchReply: true
    });
  } catch {
    hooks.liberar(userId);
    return;
  }

  const col = msg.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 120_000,
    filter: (i) => i.customId.startsWith(`juego_tt:${pid}:`)
  });
  let cerrado = false;

  const terminar = async (i, texto, color) => {
    if (cerrado) return;
    cerrado = true;
    col.stop('done');
    const payload = {
      embeds: [embed(titulo, texto, color, footer)],
      components: tableroRows(pid, board, true)
    };
    try {
      if (i && !i.replied && !i.deferred) await i.update(payload);
      else await msg.edit(payload);
    } catch {
      await msg.edit(payload).catch(() => null);
    }
    hooks.liberar(userId);
    hooks.cooldown(userId);
  };

  col.on('collect', async (i) => {
    if (cerrado) return;
    if (i.user.id !== userId) {
      return i.reply({
        content: cruz('Solo quien empezó la partida puede jugar.'),
        flags: MessageFlags.Ephemeral
      }).catch(() => null);
    }
    const idx = parseInt(i.customId.split(':').pop(), 10);
    if (!Number.isFinite(idx) || board[idx]) {
      return i.reply({ content: cruz('Ese casillero ya está ocupado.'), flags: MessageFlags.Ephemeral }).catch(() => null);
    }
    board[idx] = 'X';
    hooks.tocar(userId);
    let fin = ganador(board);
    if (!fin) {
      const jugada = jugadaBot(board);
      if (jugada != null) board[jugada] = 'O';
      fin = ganador(board);
    }
    if (fin === 'X') return terminar(i, 'Tres en línea. Ganaste.', '#57F287');
    if (fin === 'O') return terminar(i, 'Tres en línea. Te ganó.', '#ED4245');
    if (fin === 'empate') return terminar(i, 'Empate. Tablero lleno.', PRIMARIO);
    try {
      await i.update({
        embeds: [embed(titulo, 'Tu turno.', PRIMARIO, footer)],
        components: tableroRows(pid, board, false)
      });
    } catch {
      /* ignore */
    }
  });

  col.on('end', async (_, reason) => {
    if (cerrado || reason === 'done') return;
    cerrado = true;
    await msg.edit({
      embeds: [embed(titulo, 'Se cortó por tiempo.', PRIMARIO, footer)],
      components: tableroRows(pid, board, true)
    }).catch(() => null);
    hooks.liberar(userId);
    hooks.cooldown(userId);
  });
}

async function jugarPpt(interaction, userId, hooks) {
  return juegoDeBotones({
    interaction,
    userId,
    hooks,
    titulo: 'Piedra, papel o tijera',
    descripcion: 'Elegí. Esto no mueve plata.',
    footer: 'Contra el bot. Sin apuesta.',
    opciones: MANOS,
    prefijo: 'juego_ppt',
    apuesta: 0,
    motivo: 'Juego ppt',
    resolver: (eleccion) => {
      const bot = MANOS[Math.floor(Math.random() * MANOS.length)].id;
      const r = manoVs(eleccion, bot);
      const cuerpo = `Vos: **${eleccion}**. El bot: **${bot}**.`;
      if (r === 0) return { cuerpo, linea: 'Empate.', color: PRIMARIO, credito: 0, motivo: '' };
      if (r > 0) return { cuerpo, linea: 'Le ganaste.', color: '#57F287', credito: 0, motivo: '' };
      return { cuerpo, linea: 'Te ganó.', color: '#ED4245', credito: 0, motivo: '' };
    }
  });
}

function textoPalabra(intentos, revelada, gano) {
  const lineas = intentos.length
    ? intentos.map((it, i) => `**${i + 1}.** ${it.guess}\n${it.marca}`).join('\n')
    : '_ _ _ _ _';
  let cierre = '';
  if (revelada && gano) cierre = `\n\nEra **${revelada}**.`;
  else if (revelada) cierre = `\n\nNo era. La palabra era **${revelada}**.`;
  else cierre = '\n\nCinco letras. Sin acentos, da igual.';
  return `${lineas}${cierre}`;
}

function modalPalabra(pid) {
  return new ModalBuilder()
    .setCustomId(`juego_pal_modal:${pid}`)
    .setTitle('Cinco letras')
    .addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('letra')
          .setLabel('Palabra')
          .setPlaceholder('calle')
          .setStyle(TextInputStyle.Short)
          .setMinLength(5)
          .setMaxLength(5)
          .setRequired(true)
      )
    );
}

async function jugarPalabra(interaction, userId, hooks) {
  if (!hooks.tomar(userId)) {
    return efimero(interaction, `${E.lock || '🔒'} Ya tenés una partida abierta. Terminala antes de jugar otra.`);
  }
  const palabra = PALABRAS[Math.floor(Math.random() * PALABRAS.length)];
  const pid = idPartida(userId);
  const intentos = [];
  const titulo = 'La palabra';
  const footer = '= bien puesta · ~ está, en otro lugar · . no está. No paga.';
  const boton = () => new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`juego_pal:${pid}`)
      .setLabel('Probar')
      .setStyle(ButtonStyle.Secondary)
  );
  const botonOff = () => new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`juego_pal_off:${pid}`)
      .setLabel('Probar')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true)
  );

  let msg;
  try {
    msg = await interaction.reply({
      embeds: [embed(titulo, textoPalabra(intentos, null, false), PRIMARIO, footer)],
      components: [boton()],
      fetchReply: true
    });
  } catch {
    hooks.liberar(userId);
    return;
  }

  let viva = true;
  while (viva && intentos.length < 5) {
    hooks.tocar(userId);
    const press = await esperarClick(msg, `juego_pal:${pid}`, userId, 90_000);
    if (!press) {
      await msg.edit({
        embeds: [embed(titulo, textoPalabra(intentos, palabra, false), PRIMARIO, footer)],
        components: [botonOff()]
      }).catch(() => null);
      break;
    }
    try {
      await press.showModal(modalPalabra(pid));
      const sub = await press.awaitModalSubmit({
        time: 60_000,
        filter: (m) => m.customId === `juego_pal_modal:${pid}` && m.user.id === userId
      });
      const guess = normalizar(sub.fields.getTextInputValue('letra'));
      if (guess.length !== 5) {
        await sub.reply({
          content: cruz('Tiene que ser una palabra de 5 letras.'),
          flags: MessageFlags.Ephemeral
        }).catch(() => null);
        continue;
      }
      if (intentos.some((it) => it.guess === guess)) {
        await sub.reply({
          content: cruz('Esa ya la probaste.'),
          flags: MessageFlags.Ephemeral
        }).catch(() => null);
        continue;
      }
      intentos.push({ guess, marca: marcar(guess, palabra) });
      const gano = guess === palabra;
      const fin = gano || intentos.length >= 5;
      await sub.update({
        embeds: [embed(
          titulo,
          textoPalabra(intentos, fin ? palabra : null, gano),
          gano ? '#57F287' : fin ? '#ED4245' : PRIMARIO,
          footer
        )],
        components: fin ? [botonOff()] : [boton()]
      });
      if (fin) viva = false;
    } catch {
      /* cerró el formulario o se venció: el botón sigue ahí */
    }
  }

  hooks.liberar(userId);
  hooks.cooldown(userId);
}

export function esJuegoExtra(sub) {
  return JUEGOS.has(sub);
}

export async function ejecutarJuegoExtra({ interaction, userId, sub, hooks }) {
  if (!JUEGOS.has(sub)) return false;
  if (sub === 'dados') await jugarDados(interaction, userId, hooks);
  else if (sub === 'cartas') await jugarCartas(interaction, userId, hooks);
  else if (sub === 'alto-bajo') await jugarAltoBajo(interaction, userId, hooks);
  else if (sub === 'penal') await jugarPenal(interaction, userId, hooks);
  else if (sub === 'carrera') await jugarCarrera(interaction, userId, hooks);
  else if (sub === 'tateti') await jugarTateti(interaction, userId, hooks);
  else if (sub === 'ppt') await jugarPpt(interaction, userId, hooks);
  else if (sub === 'palabra') await jugarPalabra(interaction, userId, hooks);
  return true;
}
