import { ApplicationCommandOptionType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from 'discord.js';
import Vehiculo from '../../../models/Vehiculo.js';
import Licencia from '../../../models/Licencia.js';
import { obtenerSaldo } from '../../utils/gestorEconomia.js';
import { obtenerTodasLasMultas } from '../../utils/gestorMultas.js';
import { obtenerArrestosPorUsuario } from '../../utils/gestorArrestos.js';
import { armarInventarioCompleto } from '../../utils/gestorTienda.js';
import { textoAlquilerDe } from '../../utils/gestorAlquileres.js';
import { TIENDA_COLOR } from '../../config/tiendaServer.js';
import { E, EMOJI_DEF } from '../../config/emojis.js';
import { db } from '../../utils/database.js';
import { discordToRoblox } from '../../utils/gestorBloxlink.js';

import { sincronizarRolLicencia } from '../../utils/gestorLicencias.js';

function candidatosRoblox(usuario, miembroGuild) {
    const crudos = [
        miembroGuild?.nickname,
        miembroGuild?.displayName,
        usuario?.globalName,
        usuario?.username,
        usuario?.displayName
    ];
    const lista = [];
    for (const valor of crudos) {
        const limpio = String(valor || '').trim();
        if (!limpio) continue;
        lista.push(limpio);
        const sinSub = limpio.replace(/sub$/i, '');
        if (sinSub.length >= 3 && sinSub !== limpio) lista.push(sinSub);
    }
    const vistos = new Set();
    return lista.filter((nombre) => {
        if (!/^[A-Za-z0-9_]{3,20}$/.test(nombre)) return false;
        const clave = nombre.toLowerCase();
        if (vistos.has(clave)) return false;
        vistos.add(clave);
        return true;
    });
}

async function robloxPorNombre(usuario, miembroGuild) {
    const nombres = candidatosRoblox(usuario, miembroGuild);
    if (!nombres.length) return null;
    const busqueda = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: nombres.slice(0, 10), excludeBannedUsers: false })
    });
    if (!busqueda.ok) return null;
    const datos = await busqueda.json();
    const porNombre = new Map(
        (datos?.data || []).map((item) => [String(item.requestedUsername || '').toLowerCase(), item])
    );
    for (const nombre of nombres) {
        const encontrado = porNombre.get(nombre.toLowerCase());
        if (encontrado?.id) return encontrado;
    }
    return null;
}

async function obtenerVehiculosUsuario(usuarioId) {
    try {
        const vehiculos = await Vehiculo.find({ usuario_id: usuarioId });
        return vehiculos;
    } catch (error) {
        console.error('Error consultando vehículos en MongoDB:', error);
        return [];
    }
}


const LOGROS_MENSAJES = [1000, 2500, 5000, 10000, 20000];
const LOGROS_REACCIONES = [25, 50, 150, 300, 500];
const LOGROS_ECONOMIA = [100000, 250000, 500000, 750000, 1000000];

async function contarMensajesUsuario(guildId, userId) {
    const uid = String(userId);
    const gid = String(guildId);
    let total = 0;
    total += Number(await db.get(`mensajes_totales:${gid}:${uid}`, 0)) || 0;
    // legacy sin guild
    total += Number(await db.get(`mensajes_totales:${uid}`, 0)) || 0;
    return total;
}

async function contarReaccionesUsuario(guildId, userId) {
    const uid = String(userId);
    const gid = String(guildId);
    return Number(await db.get(`reacciones_sesiones:${gid}:${uid}`, 0)) || 0;
}

function lineasLogros(actual, umbrales, formatear) {
    const desbloqueados = umbrales.filter((u) => actual >= u);
    const siguiente = umbrales.find((u) => actual < u);
    const lineas = umbrales.map((u) => {
        const ok = actual >= u;
        return `${ok ? (E.tilde || '✅') : (E.lock || '🔒')} ${formatear(u)}`;
    });
    let progreso = '';
    if (siguiente != null) {
        progreso = `**Progreso:** ${formatear(actual)} / ${formatear(siguiente)}`;
    } else if (desbloqueados.length === umbrales.length) {
        progreso = `**Progreso:** ${formatear(actual)} · _Categoría completada_`;
    } else {
        progreso = `**Progreso:** ${formatear(actual)}`;
    }
    return { lineas, progreso, desbloqueados: desbloqueados.length, total: umbrales.length };
}


export default {
    data: {
        name: 'perfil',
        description: 'Muestra el perfil de ciudadano, su balance bancario, cuenta de Roblox, vehículos y multas.',
        options: [
            {
                name: 'usuario',
                description: 'Selecciona al miembro que deseas buscar. Si lo dejas vacío, muestra tu propio perfil.',
                type: ApplicationCommandOptionType.User,
                required: false
            }
        ]
    },

    async execute(interaction) {
        await interaction.deferReply();

        const miembro = interaction.options.getUser('usuario') || interaction.user;

        const vinculo = await discordToRoblox(interaction.guild.id, miembro.id);
        if (vinculo.reason === 'not_linked') {
            const embedError = new EmbedBuilder()
                .setTitle((E.cruz || '❌') + ' Todavía no estás verificado en este servidor')
                .setDescription(`> <@${miembro.id}> no está vinculado con Bloxlink **en Southwest Florida 00Y4n**.\n\nTener la cuenta en blox.link no alcanza. Entrá a [blox.link](https://blox.link), elegí este servidor y vinculá Roblox. Después usá el botón **Verificar con Bloxlink**.`)
                .setColor('#ff3333')
                .setTimestamp();
            return await interaction.editReply({ embeds: [embedError] });
        }

        let robloxId = vinculo.ok ? vinculo.robloxId : null;
        let robloxUsername = 'No disponible';

        if (!robloxId) {
            try {
                const miembroNick =
                    interaction.guild.members.cache.get(miembro.id) ||
                    (await interaction.guild.members.fetch(miembro.id).catch(() => null));
                const encontrado = await robloxPorNombre(miembro, miembroNick);
                if (encontrado?.id) {
                    robloxId = String(encontrado.id);
                    robloxUsername = encontrado.name || robloxUsername;
                }
            } catch (_) {}
        }

        if (robloxId && robloxUsername === 'No disponible') {
            try {
                const respuestaRobloxUser = await fetch(`https://users.roblox.com/v1/users/${robloxId}`);
                if (respuestaRobloxUser.ok) {
                    const datosRobloxUser = await respuestaRobloxUser.json();
                    robloxUsername = datosRobloxUser.name;
                }
            } catch (_) {
                robloxUsername = `ID: ${robloxId}`;
            }
        }

        let fotoAvatar = 'https://images.rbxcdn.com/60882e79603edcd5911b7f92025edcc6.png';
        if (robloxId) {
            try {
                const respuestaThumb = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxId}&size=150x150&format=Png&isCircular=false`);
                if (respuestaThumb.ok) {
                    const datosThumb = await respuestaThumb.json();
                    if (datosThumb.data && datosThumb.data.length > 0 && datosThumb.data[0].imageUrl) {
                        fotoAvatar = datosThumb.data[0].imageUrl;
                    }
                }
            } catch (_) {}
        }

        const lineaRoblox = robloxId
            ? `${E.dot} **Perfil de Roblox:** [${robloxUsername}](https://www.roblox.com/users/${robloxId}/profile)\n`
            : `${E.dot} **Perfil de Roblox:** No disponible. Bloxlink no respondió.\n`;

        const autosRegistrados = await obtenerVehiculosUsuario(miembro.id);
        const saldoActual = await obtenerSaldo(miembro.id);

        // Solo la DB define el estado. Sin documento = Sin licencia (nunca Activa por defecto).
        let datosLicencia = await Licencia.findOne({ usuario_id: miembro.id });
        let estadoLicencia = (datosLicencia && datosLicencia.estado) ? datosLicencia.estado : 'Sin licencia';

        // Resync rol ↔ DB: Activa sin rol → se asigna; no Activa con rol → se quita.
        try {
            const miembroGuild =
                interaction.guild.members.cache.get(miembro.id) ||
                (await interaction.guild.members.fetch(miembro.id).catch(() => null));
            if (miembroGuild) await sincronizarRolLicencia(miembroGuild, estadoLicencia);
        } catch (_) {}

        let textoLicenciaVisual = '⚪ Sin licencia';
        if (estadoLicencia === 'Activa') textoLicenciaVisual = E.tilde + ' Activa';
        else if (estadoLicencia === 'Suspendida') textoLicenciaVisual = '🟡 Suspendida';
        else if (estadoLicencia === 'Revocada') textoLicenciaVisual = '🔴 Revocada';
        else textoLicenciaVisual = '⚪ Sin licencia';

        const multasData = await obtenerTodasLasMultas();
        const arrayMultas = Array.isArray(multasData) ? multasData : Object.values(multasData || {});
        const multasUsuario = arrayMultas.filter(m => String(m.usuarioId || m.usuario_id) === String(miembro.id));
        const multasPendientes = multasUsuario.filter(m => m.estado === 'PENDIENTE');
        const deudaTotal = multasPendientes.reduce((acc, m) => acc + (Number(m.monto) || 0), 0);

        // Orden de Arresto: solo mostrar si tiene el rol activo en el servidor
        const ROL_ORDEN_ARRESTO = '1529152491545952316';
        let tieneOrdenArresto = false;
        try {
            const miembroGuild =
                interaction.guild.members.cache.get(miembro.id) ||
                (await interaction.guild.members.fetch(miembro.id).catch(() => null));
            tieneOrdenArresto = Boolean(miembroGuild?.roles?.cache?.has(ROL_ORDEN_ARRESTO));
        } catch (_) {}
        const lineaOrdenArresto = tieneOrdenArresto
            ? `${E.dot} **Orden de Arresto:** ${E.warn || '🚨'} **Activa**\n`
            : '';

        const perfilEmbed = new EmbedBuilder()
            .setTitle(E.perfil + ' Southwest Florida | *Perfil de Ciudadano*')
            .setDescription(
                `> Ficha de registro oficial del ciudadano dentro de nuestra base de datos de regulaciones de tránsito y economía.\n\n` +
                `${E.dot} **Usuario:** <@${miembro.id}>\n` +
                lineaRoblox +
                `${E.dot} **Estado de Licencia:** ${textoLicenciaVisual}\n` +
                `${E.dot} **Balance Bancario:** **$${saldoActual.toLocaleString()}**\n` +
                `${E.dot} **Vehículos Registrados:** \`${autosRegistrados.length}\`\n` +
                `${E.dot} **Multas Pendientes:** \`${multasPendientes.length}\` ${deudaTotal > 0 ? `*(Deuda: $${deudaTotal.toLocaleString()})*` : '*(Al día)*'}\n` +
                lineaOrdenArresto +
                `\n⤷ *Para registrar una nueva unidad en tu garaje utiliza el comando \`/matricula registrar\` de forma pública.*`
            )
            .setThumbnail(fotoAvatar)
            .setImage('https://media.discordapp.net/attachments/1505017301089652898/1582480416680448090/Perfil_Ciudadano_Navidad_1.png?ex=6b22e73c&is=6b2195bc&hm=ae666e7077acdf123021b08c407635731ebe24bb7a96ecd3de867e29354a0400&format=webp&quality=lossless')
            .setColor('#74d4fc')
            .setFooter({ text: `${interaction.guild.name} • Registro Civil`, iconURL: interaction.guild.iconURL() })
            .setTimestamp();

        const botonera = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`regs_${miembro.id}`).setLabel('Matrículas').setStyle(ButtonStyle.Secondary).setEmoji({ id: EMOJI_DEF.auto.id }),
            new ButtonBuilder().setCustomId(`multas_${miembro.id}`).setLabel('Historial').setStyle(ButtonStyle.Secondary).setEmoji({ id: EMOJI_DEF.multa.id }),
            new ButtonBuilder().setCustomId(`invtienda_${miembro.id}`).setLabel('Inventario').setStyle(ButtonStyle.Secondary).setEmoji({ id: EMOJI_DEF.mochila.id }),
            new ButtonBuilder().setCustomId(`logros_${miembro.id}`).setLabel('Logros').setStyle(ButtonStyle.Secondary).setEmoji({ id: EMOJI_DEF.trofeo.id })
        );

        const mensajePerfil = await interaction.editReply({ embeds: [perfilEmbed], components: [botonera] });

        const recolector = mensajePerfil.createMessageComponentCollector({
            filter: (i) => i.customId.startsWith('regs_') || i.customId.startsWith('multas_') || i.customId.startsWith('invtienda_') || i.customId.startsWith('logros_'),
            time: 86400000
        });

        recolector.on('collect', async (botonInteraction) => {
            if (botonInteraction.customId.startsWith('logros_')) {
                const targetId = botonInteraction.customId.replace('logros_', '');
                const guildId = botonInteraction.guildId;

                const [msgs, reacts, saldo] = await Promise.all([
                    contarMensajesUsuario(guildId, targetId),
                    contarReaccionesUsuario(guildId, targetId),
                    obtenerSaldo(targetId)
                ]);

                const catMsg = lineasLogros(msgs, LOGROS_MENSAJES, (n) => `${Number(n).toLocaleString('es-AR')} mensajes`);
                const catReact = lineasLogros(reacts, LOGROS_REACCIONES, (n) => `${Number(n).toLocaleString('es-AR')} reacciones`);
                const catEco = lineasLogros(saldo, LOGROS_ECONOMIA, (n) => `$${Number(n).toLocaleString('es-AR')}`);

                const embedLogros = new EmbedBuilder()
                    .setTitle(`${E.trofeo || ''} Logros`)
                    .setDescription(
                        `Ciudadano: <@${targetId}>\n\n` +
                        `${E.msj || '💬'} **Mensajes** (${catMsg.desbloqueados}/${catMsg.total})\n` +
                        `${catMsg.progreso}\n` +
                        catMsg.lineas.join('\n') +
                        `\n\n${E.tilde || '✅'} **Reacciones en sesiones** (${catReact.desbloqueados}/${catReact.total})\n` +
                        `${catReact.progreso}\n` +
                        catReact.lineas.join('\n') +
                        `\n\n${E.dinero || '💰'} **Economía** (${catEco.desbloqueados}/${catEco.total})\n` +
                        `${catEco.progreso}\n` +
                        catEco.lineas.join('\n')
                    )
                    .setColor('#74d4fc')
                    .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™ · Logros' })
                    .setTimestamp();

                return await botonInteraction.reply({ embeds: [embedLogros], flags: MessageFlags.Ephemeral });
            }

            if (botonInteraction.customId.startsWith('invtienda_')) {
                const targetId = botonInteraction.customId.replace('invtienda_', '');
                let member = null;
                try { member = await botonInteraction.guild.members.fetch(targetId); } catch (_) {}
                const { texto } = await armarInventarioCompleto(targetId, member);
                const alquiler = await textoAlquilerDe(targetId);
                let cuerpo = `Usuario: <@${targetId}>\n\n${texto}`;
                if (alquiler) cuerpo += `\n\n${alquiler}`;
                if (cuerpo.length > 4000) cuerpo = `${cuerpo.slice(0, 3990)}…`;
                const embedInv = new EmbedBuilder()
                    .setTitle(`${E.mochila || ''} Inventario`)
                    .setDescription(cuerpo)
                    .setColor(TIENDA_COLOR)
                    .setFooter({ text: 'Tienda del servidor 00Y4n' });
                return await botonInteraction.reply({ embeds: [embedInv], flags: MessageFlags.Ephemeral });
            }

            const [tipo, targetId] = botonInteraction.customId.split('_');

            if (tipo === 'regs') {
                const listaAutosActuales = await obtenerVehiculosUsuario(targetId);
                if (listaAutosActuales.length === 0) {
                    const embedVacio = new EmbedBuilder()
                        .setTitle(E.carpeta + ' Vehículos Registrados')
                        .setDescription(`No se encontraron vehículos ni patentes activas registradas en el sistema para <@${targetId}>.`)
                        .setColor('#74d4fc')
                        .setFooter({ text: 'Sistema de Tránsito Oficial' });
                    return await botonInteraction.reply({ embeds: [embedVacio], flags: MessageFlags.Ephemeral });
                }
                const stringAutos = listaAutosActuales.map((auto, index) =>
                    `**${index + 1}. ${auto.marca} ${auto.modelo} (${auto.ano || auto.anio || auto.año})**\n` +
                    `> • Color: ${auto.color}\n` +
                    `> • Matrícula: \`${auto.patente}\``
                ).join('\n\n');
                const embedConAutos = new EmbedBuilder()
                    .setTitle(E.lista + ' Vehículos Registrados')
                    .setDescription(`Lista de vehículos activos en el sistema para <@${targetId}>:\n\n${stringAutos}`)
                    .setColor('#74d4fc')
                    .setFooter({ text: 'Sistema de Tránsito Oficial' });
                return await botonInteraction.reply({ embeds: [embedConAutos], flags: MessageFlags.Ephemeral });
            }

            if (tipo === 'multas') {
                const multasNuevas = await obtenerTodasLasMultas();
                const arrayMultasActuales = Array.isArray(multasNuevas) ? multasNuevas : Object.values(multasNuevas || {});
                const multasUsuarioActuales = arrayMultasActuales.filter(multa => String(multa.usuarioId || multa.usuario_id) === String(targetId));

                const fmt = (iso) => {
                    if (!iso) return null;
                    try {
                        return new Date(iso).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires' });
                    } catch {
                        return String(iso);
                    }
                };

                let seccionMultas = '';
                if (multasUsuarioActuales.length === 0) {
                    seccionMultas = `${E.tilde} El usuario <@${targetId}> **no tiene ningún tipo de multa.**`;
                } else {
                    const stringMultas = multasUsuarioActuales
                        .slice()
                        .sort((a, b) => Number(a.id) - Number(b.id))
                        .map((multa) => {
                            const estadoTexto =
                                multa.estado === 'PAGADA'
                                    ? '🟢 **PAGADA**'
                                    : multa.estado === 'ANULADA'
                                      ? '⚪ **ANULADA**'
                                      : '🔴 **PENDIENTE**';
                            const oficial = multa.emisorId || multa.oficialId || multa.oficial_id || multa.emisor_id;
                            const oficialTxt = oficial ? `<@${oficial}>` : 'Sin registrar';
                            const emitida = fmt(multa.fecha);
                            const pagada = multa.estado === 'PAGADA' ? fmt(multa.fechaPago || multa.pagadaEn) : null;
                            const anulada = multa.estado === 'ANULADA' ? fmt(multa.fechaAnulacion) : null;
                            let line =
                                `**Multa #${multa.id}** — Estado: ${estadoTexto}\n` +
                                `> • **Razón:** ${multa.razon}\n` +
                                `> • **Monto:** $${Number(multa.monto).toLocaleString()}\n` +
                                `> • **Oficial Emisor:** ${oficialTxt}`;
                            if (emitida) line += `\n> • **Emitida:** ${emitida}`;
                            if (pagada) line += `\n> • **Pagada:** ${pagada}`;
                            if (multa.estado === 'ANULADA') {
                                if (multa.anuladoPor) line += `\n> • **Anulada por:** <@${multa.anuladoPor}>`;
                                if (multa.motivoAnulacion) line += `\n> • **Motivo anulación:** ${multa.motivoAnulacion}`;
                                if (anulada) line += `\n> • **Anulada:** ${anulada}`;
                            }
                            return line;
                        })
                        .join('\n\n');
                    seccionMultas = `${E.dot} Multas de tránsito aplicadas a <@${targetId}>:\n\n${stringMultas}`;
                }

                // Arrestos recientes (últimos 3, activos y anulados)
                let seccionArrestos = '';
                try {
                    const arrestos = await obtenerArrestosPorUsuario(targetId);
                    const recientes = (arrestos || []).slice(0, 3);
                    if (recientes.length > 0) {
                        const listaArrestos = recientes
                            .map((a) => {
                                const estadoTexto =
                                    a.estado === 'ANULADO' ? '🟢 **ANULADO**' : '🔴 **ACTIVO**';
                                const oficial = a.oficialId || a.oficial_id || a.emisorId;
                                const oficialTxt = oficial ? `<@${oficial}>` : 'Sin registrar';
                                const fecha = fmt(a.fecha);
                                let line =
                                    `**Arresto #${a.id}** — Estado: ${estadoTexto}\n` +
                                    `> • **Motivo:** ${a.motivo || 'Sin motivo'}\n` +
                                    `> • **Oficial:** ${oficialTxt}`;
                                if (fecha) line += `\n> • **Fecha:** ${fecha}`;
                                if (a.estado === 'ANULADO') {
                                    if (a.anuladoPor) line += `\n> • **Anulado por:** <@${a.anuladoPor}>`;
                                    if (a.motivoAnulacion) line += `\n> • **Motivo anulación:** ${a.motivoAnulacion}`;
                                }
                                return line;
                            })
                            .join('\n\n');
                        seccionArrestos =
                            `\n\n────────────────────────\n\n` +
                            `${E.dot} **Arrestos recientes** (últimos ${recientes.length}):\n\n${listaArrestos}`;
                    }
                } catch (e) {
                    console.error('[perfil] arrestos:', e?.message || e);
                }

                const sinNada =
                    multasUsuarioActuales.length === 0 && !seccionArrestos.includes('Arresto #');
                const embedMultas = new EmbedBuilder()
                    .setTitle(E.carpeta + ' Historial de Multas')
                    .setDescription(seccionMultas + seccionArrestos)
                    .setColor(sinNada ? '#74d4fc' : '#ff3333')
                    .setFooter({ text: 'Departamento de Policía' })
                    .setTimestamp();
                return await botonInteraction.reply({ embeds: [embedMultas], flags: MessageFlags.Ephemeral });
            }
        });
    }
};
