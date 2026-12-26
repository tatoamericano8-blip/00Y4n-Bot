import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import Historial from '../../models/Historial.js';
import Session from '../../models/Session.js';
import { sumarCuotaStaff } from './gestorCuotas.js';
import { pagarStaffSesion } from './gestorPagoHost.js';
import { finalizarYPublicarLogSesion } from './logSesionArchivo.js';
import { E, EMOJI_DEF } from '../config/emojis.js';
import { desmarcarCanalSesionActiva } from './canalSesionEmoji.js';

export const URL_IMAGEN_DEFAULT =
    'https://media.discordapp.net/attachments/1505017301089652898/1582480340096778420/Concluida_Navidad_1.png?ex=6b22e72a&is=6b2195aa&hm=f17d0352de9e29cf6e26fe0b97d56dc91c9e283d2e2c806ac03b7fa7002a7968&format=webp&quality=lossless';

const ROL_STAFF = '1512120103771050005';
const RE_CIERRE = /^(roleplay|car\s*meet)\s+concluida\.?\s*([\s\S]*)$/i;

function formatearDuracionMs(ms) {
    if (!ms || ms < 0) return 'No disponible';
    const totalMin = Math.round(ms / 60000);
    const horas = Math.floor(totalMin / 60);
    const minutos = totalMin % 60;
    const partes = [];
    if (horas > 0) partes.push(`${horas} hora${horas !== 1 ? 's' : ''}`);
    if (minutos > 0 || horas === 0) partes.push(`${minutos} minuto${minutos !== 1 ? 's' : ''}`);
    return partes.join(' y ');
}

export async function ejecutarCierre({ client, guild, channel, user, tipo, notasHost, fotoUrl, mensajeId }) {
    const fechaFin = new Date();
    const guildId = guild.id;

    let sesionActiva = null;
    let fechaInicio = null;
    let horasCalculadas = 0;
    let minutosCalculados = 0;
    let duracionMostrar = 'No disponible';
    let pagos = { host: 0, cohost: 0, supervisor: 0 };

    try {
        sesionActiva = await Session.findOneAndUpdate(
            {
                guildId,
                tipo,
                estado: { $in: ['activa', 'esperando_reacciones'] }
            },
            {
                estado: 'cerrada',
                fechaCierre: fechaFin
            },
            { sort: { fechaInicio: -1 }, new: true }
        );

        if (sesionActiva?.fechaInicio) {
            fechaInicio = new Date(sesionActiva.fechaInicio);
            const ms = fechaFin.getTime() - fechaInicio.getTime();
            horasCalculadas = Number((ms / 3600000).toFixed(2));
            minutosCalculados = Math.max(0, Math.round(ms / 60000));
            duracionMostrar = formatearDuracionMs(ms);
            sesionActiva.duracionMinutos = minutosCalculados;
            let pico = Math.max(
                Number(sesionActiva.reaccionesPico) || 0,
                Array.isArray(sesionActiva.reacciones) ? sesionActiva.reacciones.length : 0
            );
            try {
                const msgId = sesionActiva.idInicio;
                if (msgId && channel) {
                    const msg = await channel.messages.fetch(msgId).catch(() => null);
                    if (msg) {
                        for (const [, reac] of msg.reactions.cache) {
                            const c = reac.count || 0;
                            let bots = 0;
                            try {
                                const us = await reac.users.fetch();
                                bots = us.filter((u) => u.bot).size;
                            } catch {
                                bots = 1;
                            }
                            pico = Math.max(pico, Math.max(0, c - bots));
                        }
                    }
                }
            } catch (_) {}
            sesionActiva.reaccionesPico = pico;
            await sesionActiva.save().catch(() => null);
        } else {
            horasCalculadas = 0;
            minutosCalculados = 0;
            duracionMostrar = 'No registrada';
        }

        const hostId = sesionActiva?.hostId || user.id;
        const supervisorId = sesionActiva?.supervisorId || null;
        const coHostId = sesionActiva?.coHostId || null;
        const hostSigue = sesionActiva?.hostActivo !== false;
        const horasHost = horasCalculadas > 0 ? horasCalculadas : 0;
        const horasCohost = horasCalculadas > 0 ? Number((horasCalculadas * 0.5).toFixed(2)) : 0;
        const horasSup = horasCalculadas > 0 ? Number((horasCalculadas * 0.25).toFixed(2)) : 0;

        const noSumarCuota =
            !sesionActiva ||
            sesionActiva.cierreForzado === true ||
            sesionActiva.cuentaParaCuota === false;

        const MIN_REF_CUOTA = 120;
        const creditoSesion = Math.max(0, Number(minutosCalculados) || 0) / MIN_REF_CUOTA;
        const credito = Math.round(creditoSesion * 100) / 100;

        if (noSumarCuota) {
            console.log(`[cerrar] Sin cuota. host=${hostId}`);
        } else {
            if (hostSigue && hostId) {
                await sumarCuotaStaff(guildId, hostId, {
                    horas: horasHost,
                    sesionesOrganizadas: credito,
                    motivo: `Cierre de sesion ${tipo} (host) — ${duracionMostrar} · crédito ${credito} (${minutosCalculados}m, ref ${MIN_REF_CUOTA}m)`,
                    executorId: user.id
                });
            }
            if (coHostId && coHostId !== hostId) {
                await sumarCuotaStaff(guildId, coHostId, {
                    horas: horasCohost || 0.25,
                    sesionesCohost: credito,
                    motivo: `Cierre de sesion ${tipo} (co-host) — ${duracionMostrar} · crédito ${credito} (${minutosCalculados}m, ref ${MIN_REF_CUOTA}m)`,
                    executorId: user.id
                });
            }
            if (supervisorId && supervisorId !== hostId && supervisorId !== coHostId) {
                await sumarCuotaStaff(guildId, supervisorId, {
                    horas: horasSup,
                    sesionesSupervisadas: credito,
                    motivo: `Cierre de sesion ${tipo} (supervisor) — ${duracionMostrar} · crédito ${credito} (${minutosCalculados}m, ref ${MIN_REF_CUOTA}m)`,
                    executorId: user.id
                });
            }
            console.log(
                `[cerrar] Crédito sesión=${credito} (${minutosCalculados}m, ref ${MIN_REF_CUOTA}m = 2h)`
            );
        }

        if (!noSumarCuota) {
            try {
                pagos = await pagarStaffSesion({
                    hostId: hostSigue ? hostId : null,
                    coHostId,
                    supervisorId,
                    duracionMinutos: minutosCalculados,
                    cuentaParaCuota: true
                });
            } catch (e) {
                console.error('[cerrar] Error pago host:', e?.message || e);
            }
        }

        await Historial.create({
            evento: 'SESION_CERRADA',
            mensajeId: mensajeId || user.id,
            idInicio: sesionActiva?.idInicio || mensajeId || user.id,
            guildId,
            hostId,
            hostTag: user.tag,
            tipo,
            detalles: {
                duracionTexto: duracionMostrar,
                duracionMinutos: minutosCalculados,
                horasSumadas: horasCalculadas,
                fechaInicio: fechaInicio?.toISOString() || null,
                fechaFin: fechaFin.toISOString(),
                supervisorId,
                coHostId,
                hostSigue,
                motivo: notasHost,
                sinCuota: noSumarCuota,
                pagos
            }
        });
    } catch (dbError) {
        console.error('Error actualizando la base de datos en /cerrar:', dbError);
    }

    try {
        const cuatroHorasAtras = Date.now() - 4 * 60 * 60 * 1000;
        let lastId = undefined;
        for (let i = 0; i < 3; i++) {
            const mensajes = await channel.messages.fetch({
                limit: 100,
                ...(lastId ? { before: lastId } : {})
            });
            if (!mensajes.size) break;
            const botId = client.user.id;
            const aBorrar = [];
            for (const m of mensajes.values()) {
                if (m.createdTimestamp < cuatroHorasAtras) continue;
                if (m.author?.id === botId) aBorrar.push(m);
            }
            if (aBorrar.length) {
                await channel.bulkDelete(aBorrar, true).catch(() => null);
            }
            lastId = mensajes.last()?.id;
        }
    } catch (error) {
        console.error('Error limpiando mensajes en /cerrar:', error);
    }

    const titulo = E.a2alas + ` Southwest Florida Comunidad 00Y4n — __*Sesión Finalizada*__ ` + E.a2alas;

    const inicioUnix = fechaInicio ? Math.floor(fechaInicio.getTime() / 1000) : null;
    const finUnix = Math.floor(fechaFin.getTime() / 1000);
    const hostMencion = sesionActiva?.hostId || user.id;

    const lineasTiempo = [];
    if (inicioUnix) {
        lineasTiempo.push(E.jpuntderecha + ` **Hora de inicio:** <t:${inicioUnix}:F>`);
    } else {
        lineasTiempo.push(E.jpuntderecha + ` **Hora de inicio:** No registrada`);
    }
    lineasTiempo.push(E.jpuntderecha + ` **Hora de cierre:** <t:${finUnix}:F>`);
    lineasTiempo.push(E.jpuntderecha + ` **Duración:** ${duracionMostrar}`);

    let pagosTxt = '';
    if (pagos && (pagos.host || pagos.cohost)) {
        pagosTxt =
            `\n` + E.jpuntderecha + ` **Pagos staff:** Host $${Number(pagos.host).toLocaleString()}` +
            (pagos.cohost ? ` · Co-host $${Number(pagos.cohost).toLocaleString()}` : '') +
            (pagos.supervisor ? ` · Supervisor $${Number(pagos.supervisor).toLocaleString()}` : '');
    }

    const embedCierre = new EmbedBuilder()
        .setTitle(titulo)
        .setDescription(
            E.dot + ` <@${hostMencion}> **ha finalizado su servidor.** Agradecemos a todos los que participaron y los invitamos a volver pronto para la próxima sesión.\n\n` +
                lineasTiempo.join('\n') +
                pagosTxt +
                `\n\n` + E.menos + ` **Notas del host:** ${notasHost}` +
                `\n\n` + E.replican + ` *Los servidores se hostean de forma activa a lo largo del día mientras trabajamos hacia el objetivo de hosting 24/7. No te desanimes si no hay una sesión en curso — otra comenzará pronto*.`
        )
        .setColor('#74d4fc');

    if (fotoUrl) embedCierre.setImage(fotoUrl);
    else embedCierre.setImage(URL_IMAGEN_DEFAULT);

    const idSesionFeedback = sesionActiva?.idInicio || mensajeId || user.id;
    const filaComponentes = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`abrir_feedback_swfl:${idSesionFeedback}`)
            .setLabel('Opinion de la Sesion')
            .setEmoji(EMOJI_DEF.lista.id)
            .setStyle(ButtonStyle.Secondary)
    );

    try {
        await finalizarYPublicarLogSesion(client, sesionActiva, {
            notas: notasHost
        });
    } catch (e) {
        console.error('[cerrar] log sesion:', e?.message || e);
    }

    await desmarcarCanalSesionActiva(channel);
    await channel.send({ embeds: [embedCierre], components: [filaComponentes] });
    const { alCerrarSesion } = await import('./entrenadorStaff.js');
    await alCerrarSesion(client, sesionActiva, { forzado: false }).catch((e) => {
        console.error('[entrenador] cierre:', e?.message || e);
    });
}

export async function intentarCierrePorTexto(message) {
    const texto = String(message.content || '').trim();
    const encontrado = texto.match(RE_CIERRE);
    if (!encontrado) return false;

    if (!message.member) {
        message.member = await message.guild.members.fetch(message.author.id).catch(() => null);
    }
    if (!message.member?.roles?.cache?.has(ROL_STAFF)) return false;

    const tipo = /roleplay/i.test(encontrado[1]) ? 'rp' : 'meet';
    const notas = String(encontrado[2] || '').trim();
    const adjunto = [...message.attachments.values()].find((a) => {
        const tipoArchivo = String(a.contentType || '');
        return tipoArchivo.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(a.name || a.url || '');
    });

    await ejecutarCierre({
        client: message.client,
        guild: message.guild,
        channel: message.channel,
        user: message.author,
        tipo,
        notasHost: notas || 'Sin notas adicionales.',
        fotoUrl: adjunto?.url || null,
        mensajeId: message.id
    });
    await message.delete().catch(() => null);
    return true;
}
