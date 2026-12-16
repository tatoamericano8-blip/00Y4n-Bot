import { EmbedBuilder } from 'discord.js';
import { E, EMOJI_DEF } from '../config/emojis.js';

// --- DICCIONARIO COMPLETO DE EMOJIS CUSTOM (00Y4n) ---
const EMOJIS = {
    // Estáticos
    link: E.hyperlink,
    cruz: E.cruz,
    warn: E.warn,
    cirPunto: E.dot,
    flechaH: E.flecha,
    flechaV: E.flecha,
    star: E.primer_puesto,
    tilde: {
        id: EMOJI_DEF.tilde.id,
        tag: E.tilde
    },
    // Números estáticos
    n1: E.uno,
    n2: E.dos,
    n3: E.tres,
    n4: E.cuatro,

    // Animados (Movimiento)
    coraMov: E.acoraflotante,
    floresMov: E.aflores,
    caramMov: E.aalas,
    circMov: E.aconfeti,
    coraaMov: E.acorarotacion
};

export default {
    name: 'messageReactionAdd',
    async execute(reaction, user) {
        // Ignoramos reacciones de bots
        if (user.bot) return;

        // Estabilizamos la reacción parcial si viene de mensajes viejos
        if (reaction.partial) {
            try {
                await reaction.fetch();
            } catch (error) {
                console.error('Error al recuperar datos de la reacción parcial:', error);
                return;
            }
        }

        const msgId = reaction.message.id;

        // Comprobamos si el mensaje está registrado en la base de inicios activos
        const startup = global.coleccionStartups?.get(msgId);
        if (!startup || startup.procesado) return;

        // Comprobamos de forma estricta si coincide con la ID de tu tilde naranja
        if (reaction.emoji.id === EMOJIS.tilde.id) {
            
            // Restamos 1 para descontar la reacción inicial que añade el bot obligatoriamente
            const votosActuales = reaction.count - 1;

            if (votosActuales >= startup.reaccionesRequeridas) {
                // Bloqueo de duplicados inmediato
                startup.procesado = true;

                const nombreSesion = startup.tipo === 'rp' ? 'Roleplay' : 'Car Meet';

                // Embed estructurado al estilo premium 00Y4n con tus nuevos emojis
                const IMAGEN_CONFIG_DEFAULT =
                    'https://media.discordapp.net/attachments/1505017301089652898/1582480340780326912/Configurando_Navidad_1.png?ex=6b238fea&is=6b223e6a&hm=a352fda65520c7464732d6ee7a4e8a6563a2bce6f83b8e0f30f7933b821cf849&format=webp&quality=lossless';
                const embedSetup = new EmbedBuilder()
                    .setTitle(`${E.a2alas} Southwest Florida Comunidad 00Y4n — __*Configuración del Servidor*__ ${E.a2alas}`)
                    .setDescription(
                        `${E.dot} <@${startup.hostId}> **ha comenzado a configurar su servidor** para la sesión de **${nombreSesion}!** Los miembros con acceso anticipado podrán unirse en breve usando el enlace del FastPass. ¡Asegurate de boostear el servidor para obternerlo!\n\n` +
                        `${E.flechareplica} __Por favor sé paciente y dale al host un tiempo razonable para configurar__.`
                    )
                    .setColor('#74d4fc')
                    .setImage(IMAGEN_CONFIG_DEFAULT);

                    // Responde directamente al embed de los votos conectando los mensajes de manera limpia
                await reaction.message.reply({
                    embeds: [embedSetup]
                });

                // Aviso privado al host: el inicio alcanzó las reacciones y ya puede configurar.
                try {
                    const client = global.discordClient || global.client;
                    const host = client ? await client.users.fetch(startup.hostId) : null;
                    if (host) {
                        const embedReminder = new EmbedBuilder()
                            .setColor('#edfeff')
                            .setTitle(`${E.warn} Recordatorio de configuración ${E.warn}`)
                            .setDescription(
                                `${E.dot} Tu sesión de **Southwest Florida Comunidad 00Y4n** ya alcanzó las reacciones requeridas y está lista para configurar.\n\n` +
                                `${E.flecha} Cuando estés preparado, continuá con el procedimiento de lanzamiento de la sesión.`
                            )
                            .setFooter({ text: 'Southwest Florida Comunidad 00Y4n' })
                            .setTimestamp();
                        await host.send({ embeds: [embedReminder] });
                    }
                } catch (dmError) {
                    console.error('[Setup Reminder] No se pudo enviar DM al host:', dmError?.message || dmError);
                }
            }
        }
    }
};
