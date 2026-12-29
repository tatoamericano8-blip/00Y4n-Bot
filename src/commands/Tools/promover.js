import { ApplicationCommandOptionType, EmbedBuilder, MessageFlags } from 'discord.js';
import Staff from '../../../models/Staff.js';
import { programarRefreshClasificacion } from '../../utils/clasificacionStaffLive.js';
import { E } from '../../config/emojis.js';

const ROL_GERENTE_STAFF = '1452684893850177587';
const ROL_ALTO_COMANDO = '1528870731629465752';
const ROL_AC_APRENDIZ = '1586503556784201758';

const ROLES_STAFF = {
    staff_aprendiz: {
        id: '1525910197934100510',
        nombre: 'Staff Aprendiz',
        extras: ['1512120103771050005', '1528870664612614184']
    },
    junior_staff: {
        id: '1511139104912441434',
        nombre: 'Junior Staff',
        extras: []
    },
    server_staff: {
        id: '1498822180920889436',
        nombre: 'Server Staff',
        extras: []
    },
    senior_staff: {
        id: '1523834523077447811',
        nombre: 'Senior Staff',
        extras: []
    },
    lider_staff: {
        id: '1528871575581884477',
        nombre: 'Líder de Staff',
        extras: []
    }
};

const ROLES_BAJO = [
    '1528871575581884477',
    '1523834523077447811',
    '1498822180920889436',
    '1511139104912441434',
    '1525910197934100510',
    '1528870664612614184'
];

const ROLES_AC = {
    ac_aprendiz: { id: ROL_AC_APRENDIZ, nombre: 'AC Aprendiz' },
    coordinador: { id: '1528873412410216700', nombre: 'Coordinador de Staff' },
    server_admin: { id: '1528873980797390918', nombre: 'Server Administrador' },
    supervisor: { id: '1523815697329684610', nombre: 'Supervisor' },
    senior_admin: { id: '1459387617484472644', nombre: 'Senior Administrador' },
    gerente: { id: ROL_GERENTE_STAFF, nombre: 'Gerente de Staff' }
};

const PUESTOS_AC = Object.values(ROLES_AC)
    .filter((r) => r.id !== ROL_AC_APRENDIZ)
    .map((r) => r.id);

function replyError(interaction, content) {
    const msg = interaction.replied || interaction.deferred
        ? interaction.followUp.bind(interaction)
        : interaction.reply.bind(interaction);
    return msg({ content, flags: MessageFlags.Ephemeral });
}

async function guardarRango(interaction, usuario, nombre) {
    try {
        await Staff.findOneAndUpdate(
            { guildId: interaction.guildId, userId: usuario.id },
            {
                $set: {
                    rango: nombre,
                    estado: 'ACTIVO',
                    'loa.activo': false,
                    ...(nombre === 'Staff Aprendiz' ? { aprendizDesde: new Date() } : {})
                },
                $setOnInsert: {
                    guildId: interaction.guildId,
                    userId: usuario.id,
                    cuotas: {
                        horasServicio: 0,
                        sesionesOrganizadas: 0,
                        sesionesSupervisadas: 0,
                        ticketsCerrados: 0
                    },
                    estadisticasHistoricas: {
                        horasTotales: 0,
                        sesionesHosteadasTotales: 0,
                        sesionesSupervisadasTotales: 0,
                        ticketsCerradosTotales: 0
                    },
                    rachaActual: 0,
                    rachaMaxima: 0
                }
            },
            { upsert: true, new: true }
        );
        programarRefreshClasificacion(interaction.client, interaction.guildId);
    } catch (e) {
        console.error('[promover] Staff DB / clasificacion:', e?.message || e);
    }
}

async function resolverRoles(interaction, ids) {
    const roles = [];
    for (const roleId of ids) {
        const rol = await interaction.guild.roles.fetch(roleId).catch(() => null);
        if (!rol) {
            await replyError(interaction, `${E.cruz} No se encontró el rol configurado (\`${roleId}\`). Revisá que exista en el servidor.`);
            return null;
        }
        if (rol.managed) {
            await replyError(interaction, E.cruz + ' Ese rol es gestionado por una integración y no se puede asignar manualmente.');
            return null;
        }
        roles.push(rol);
    }
    return roles;
}

function puedeAsignar(interaction, roles) {
    const botMember = interaction.guild.members.me;
    const esOwner = interaction.guild.ownerId === interaction.user.id;
    for (const rol of roles) {
        if (botMember && rol.position >= botMember.roles.highest.position) {
            return 'No puedo asignar ese rol: está al mismo nivel o por encima del rol más alto del bot. Subí el rol del bot en la lista de roles.';
        }
        if (!esOwner && interaction.member.roles.highest.position <= rol.position) {
            return 'No podés asignar un rol igual o superior al tuyo en la jerarquía.';
        }
    }
    return null;
}

async function promoverStaff(interaction) {
    const usuario = interaction.options.getUser('usuario');
    const rangoKey = interaction.options.getString('rango');
    const configRango = ROLES_STAFF[rangoKey];
    const razon = interaction.options.getString('razon') || 'Desempeño destacado y cumplimiento de objetivos.';
    const notas = interaction.options.getString('notas') || 'Ninguna nota adicional.';

    if (!usuario) {
        return replyError(interaction, E.cruz + ' No se pudo obtener el usuario seleccionado. Intentá de nuevo.');
    }
    if (!configRango) {
        return replyError(interaction, E.cruz + ' Rango de staff inválido. Seleccioná una de las opciones disponibles.');
    }

    const miembroTarget = await interaction.guild.members.fetch(usuario.id).catch(() => null);
    if (!miembroTarget) {
        return replyError(interaction, E.cruz + ' No se encontró a ese miembro en el servidor.');
    }

    const rolesAAsignar = await resolverRoles(interaction, [configRango.id, ...configRango.extras]);
    if (!rolesAAsignar) return;

    const bloqueo = puedeAsignar(interaction, rolesAAsignar);
    if (bloqueo) return replyError(interaction, E.cruz + ' ' + bloqueo);

    const nuevoRol = rolesAAsignar[0];
    if (miembroTarget.roles.cache.has(nuevoRol.id)) {
        return replyError(interaction, `${E.cruz} <@${usuario.id}> ya tiene el rol **${nuevoRol.name}**.`);
    }

    try {
        const rolesPendientes = rolesAAsignar.filter((r) => !miembroTarget.roles.cache.has(r.id));
        if (rolesPendientes.length > 0) {
            await miembroTarget.roles.add(rolesPendientes, `Ascenso por ${interaction.user.tag}: ${razon}`);
        }

        await guardarRango(interaction, usuario, configRango.nombre);

        const extrasTexto = configRango.extras.length > 0
            ? `\n+ roles adicionales: ${rolesAAsignar.slice(1).map((r) => r.toString()).join(', ')}`
            : '';

        const embedPromote = new EmbedBuilder()
            .setTitle(E.aalas + ' ASCENSO DE STAFF')
            .setDescription('> Se ha registrado un ascenso oficial dentro del equipo administrativo.')
            .addFields(
                { name: '👤 Staff Ascendido', value: `<@${usuario.id}> (\`${usuario.tag}\`)`, inline: true },
                { name: '🎖️ Nuevo Rango', value: `${nuevoRol}${extrasTexto}`, inline: true },
                { name: '🛡️ Responsable', value: `<@${interaction.user.id}>`, inline: true },
                { name: '📋 Razón del Ascenso', value: `\`\`\`${razon}\`\`\``, inline: false },
                { name: '📝 Notas Adicionales', value: `\`\`\`${notas}\`\`\``, inline: false }
            )
            .setColor('#8ae6fa')
            .setThumbnail(usuario.displayAvatarURL({ size: 256 }))
            .setTimestamp();

        await interaction.reply({ content: E.tilde + ' Ascenso registrado.', flags: MessageFlags.Ephemeral });
        await interaction.channel.send({ embeds: [embedPromote] });

        try {
            const embedDM = new EmbedBuilder()
                .setTitle(E.aconfeti + ' ¡Felicidades por tu Ascenso!')
                .setDescription(`Has recibido un nuevo rango en **${interaction.guild.name}**.`)
                .addFields(
                    { name: 'Rango Otorgado', value: nuevoRol.name, inline: true },
                    { name: 'Motivo', value: razon, inline: false }
                )
                .setColor('#8ae6fa')
                .setTimestamp();
            await usuario.send({ embeds: [embedDM] });
        } catch (_) {}
    } catch (error) {
        console.error('Error al ejecutar /promover staff:', error);
        return replyError(interaction, E.cruz + ' Hubo un error al intentar asignar el rol al miembro. Revisá la jerarquía de roles del bot.');
    }
}

async function promoverAc(interaction) {
    const usuario = interaction.options.getUser('usuario');
    const puestoKey = interaction.options.getString('puesto');
    const config = ROLES_AC[puestoKey];
    const razon = interaction.options.getString('razon') || 'Pasa a observación de Alto Comando.';
    const notas = interaction.options.getString('notas') || 'Ninguna nota adicional.';

    if (!usuario) {
        return replyError(interaction, E.cruz + ' No se pudo obtener el usuario seleccionado. Intentá de nuevo.');
    }
    if (!config) {
        return replyError(interaction, E.cruz + ' Puesto de Alto Comando inválido.');
    }

    const miembroTarget = await interaction.guild.members.fetch(usuario.id).catch(() => null);
    if (!miembroTarget) {
        return replyError(interaction, E.cruz + ' No se encontró a ese miembro en el servidor.');
    }
    if (miembroTarget.id === interaction.user.id) {
        return replyError(interaction, E.cruz + ' No podés promoverte a vos mismo.');
    }
    if (miembroTarget.roles.cache.has(config.id) && (config.id !== ROL_AC_APRENDIZ || miembroTarget.roles.cache.has(ROL_ALTO_COMANDO))) {
        return replyError(interaction, `${E.cruz} <@${usuario.id}> ya tiene **${config.nombre}**.`);
    }

    const esAprendiz = config.id === ROL_AC_APRENDIZ;
    const idsAgregar = esAprendiz ? [ROL_AC_APRENDIZ, ROL_ALTO_COMANDO] : [config.id, ROL_ALTO_COMANDO];
    const idsQuitar = new Set(ROLES_BAJO);
    if (!esAprendiz) {
        idsQuitar.add(ROL_AC_APRENDIZ);
        for (const id of PUESTOS_AC) {
            if (id !== config.id) idsQuitar.add(id);
        }
    }

    const rolesAgregar = await resolverRoles(interaction, idsAgregar);
    if (!rolesAgregar) return;
    const bloqueo = puedeAsignar(interaction, rolesAgregar);
    if (bloqueo) return replyError(interaction, E.cruz + ' ' + bloqueo);

    const quitar = [];
    for (const id of idsQuitar) {
        if (!miembroTarget.roles.cache.has(id)) continue;
        const rol = interaction.guild.roles.cache.get(id) || await interaction.guild.roles.fetch(id).catch(() => null);
        if (!rol) continue;
        const botMember = interaction.guild.members.me;
        if (botMember && rol.position >= botMember.roles.highest.position) {
            return replyError(interaction, E.cruz + ' No puedo sacar **' + rol.name + '**: está por encima del bot.');
        }
        quitar.push(rol);
    }

    try {
        const pendientes = rolesAgregar.filter((r) => !miembroTarget.roles.cache.has(r.id));
        if (pendientes.length) {
            await miembroTarget.roles.add(pendientes, `Ascenso AC por ${interaction.user.tag}: ${razon}`);
        }
        if (quitar.length) {
            await miembroTarget.roles.remove(quitar, `Ascenso AC por ${interaction.user.tag}`);
        }

        await guardarRango(interaction, usuario, config.nombre);

        const embedPromote = new EmbedBuilder()
            .setTitle(E.aalas + ' ASCENSO DE ALTO COMANDO')
            .setDescription(
                esAprendiz
                    ? '> Queda en observación. El puesto de Alto Comando se define después.'
                    : '> Se ha registrado un ascenso oficial dentro de Alto Comando.'
            )
            .addFields(
                { name: '👤 Staff Ascendido', value: `<@${usuario.id}> (\`${usuario.tag}\`)`, inline: true },
                {
                    name: '🎖️ Nuevo Rango',
                    value: esAprendiz ? `<@&${ROL_AC_APRENDIZ}>\n+ <@&${ROL_ALTO_COMANDO}>` : `<@&${config.id}>\n+ <@&${ROL_ALTO_COMANDO}>`,
                    inline: true
                },
                { name: '🛡️ Responsable', value: `<@${interaction.user.id}>`, inline: true },
                { name: '📋 Razón del Ascenso', value: `\`\`\`${razon}\`\`\``, inline: false },
                { name: '📝 Notas Adicionales', value: `\`\`\`${notas}\`\`\``, inline: false }
            )
            .setColor('#8ae6fa')
            .setThumbnail(usuario.displayAvatarURL({ size: 256 }))
            .setTimestamp();

        if (quitar.length) {
            embedPromote.addFields({
                name: 'Roles retirados',
                value: quitar.map((r) => r.toString()).join(' '),
                inline: false
            });
        }

        await interaction.reply({ content: E.tilde + ' Ascenso registrado.', flags: MessageFlags.Ephemeral });
        await interaction.channel.send({ embeds: [embedPromote] });

        let mdOk = true;
        try {
            if (esAprendiz) {
                const embedDM = new EmbedBuilder()
                    .setTitle('AC Aprendiz')
                    .setDescription(
                        `Quedaste como **AC Aprendiz** en **${interaction.guild.name}**.\n\n` +
                        'Estás en una etapa de observación. Los superiores van a ver tu trabajo y con eso deciden tu puesto de Alto Comando.\n\n' +
                        '**Puestos posibles:**\n' +
                        '• Gerente de Staff\n' +
                        '• Senior Administrador\n' +
                        '• Supervisor\n' +
                        '• Server Administrador\n' +
                        '• Coordinador de Staff'
                    )
                    .setColor('#8ae6fa')
                    .setTimestamp();
                await usuario.send({ embeds: [embedDM] });
            } else {
                const embedDM = new EmbedBuilder()
                    .setTitle(E.aconfeti + ' ¡Felicidades por tu Ascenso!')
                    .setDescription(`Has recibido un nuevo rango en **${interaction.guild.name}**.`)
                    .addFields(
                        { name: 'Rango Otorgado', value: config.nombre, inline: true },
                        { name: 'Motivo', value: razon, inline: false }
                    )
                    .setColor('#8ae6fa')
                    .setTimestamp();
                await usuario.send({ embeds: [embedDM] });
            }
        } catch (_) {
            mdOk = false;
        }
        if (!mdOk) {
            await interaction.followUp({
                content: 'El ascenso quedó hecho, pero no le llegó el MD. Tiene los mensajes privados cerrados.',
                flags: MessageFlags.Ephemeral
            }).catch(() => null);
        }
    } catch (error) {
        console.error('Error al ejecutar /promover ac:', error);
        return replyError(interaction, E.cruz + ' Hubo un error al intentar asignar el rol. Revisá la jerarquía de roles del bot.');
    }
}

export default {
    data: {
        name: 'promover',
        description: 'Ascender a un miembro del Staff',
        options: [
            {
                name: 'staff',
                description: 'Ascender dentro del staff.',
                type: ApplicationCommandOptionType.Subcommand,
                options: [
                    {
                        name: 'usuario',
                        description: 'Selecciona al miembro del staff que deseas ascender.',
                        type: ApplicationCommandOptionType.User,
                        required: true
                    },
                    {
                        name: 'rango',
                        description: 'Selecciona el nuevo rol/rango de staff.',
                        type: ApplicationCommandOptionType.String,
                        required: true,
                        choices: [
                            { name: 'Staff Aprendiz', value: 'staff_aprendiz' },
                            { name: 'Junior Staff', value: 'junior_staff' },
                            { name: 'Server Staff', value: 'server_staff' },
                            { name: 'Senior Staff', value: 'senior_staff' },
                            { name: 'Líder de Staff', value: 'lider_staff' }
                        ]
                    },
                    {
                        name: 'razon',
                        description: 'Razón o motivo del ascenso.',
                        type: ApplicationCommandOptionType.String,
                        required: false
                    },
                    {
                        name: 'notas',
                        description: 'Notas adicionales sobre el desempeño o registro.',
                        type: ApplicationCommandOptionType.String,
                        required: false
                    }
                ]
            },
            {
                name: 'ac',
                description: 'Ascender a Alto Comando.',
                type: ApplicationCommandOptionType.Subcommand,
                options: [
                    {
                        name: 'usuario',
                        description: 'Staff que vas a ascender.',
                        type: ApplicationCommandOptionType.User,
                        required: true
                    },
                    {
                        name: 'puesto',
                        description: 'Puesto de Alto Comando.',
                        type: ApplicationCommandOptionType.String,
                        required: true,
                        choices: [
                            { name: 'AC Aprendiz', value: 'ac_aprendiz' },
                            { name: 'Coordinador de Staff', value: 'coordinador' },
                            { name: 'Server Administrador', value: 'server_admin' },
                            { name: 'Supervisor', value: 'supervisor' },
                            { name: 'Senior Administrador', value: 'senior_admin' },
                            { name: 'Gerente de Staff', value: 'gerente' }
                        ]
                    },
                    {
                        name: 'razon',
                        description: 'Razón o motivo del ascenso.',
                        type: ApplicationCommandOptionType.String,
                        required: false
                    },
                    {
                        name: 'notas',
                        description: 'Notas adicionales sobre el desempeño o registro.',
                        type: ApplicationCommandOptionType.String,
                        required: false
                    }
                ]
            }
        ]
    },

    async execute(interaction) {
        if (!interaction.member.roles.cache.has(ROL_GERENTE_STAFF)) {
            return interaction.reply({
                content: E.cruz + ' Solo **Gerente de Staff** puede usar `/promover`.',
                flags: MessageFlags.Ephemeral
            });
        }

        const sub = interaction.options.getSubcommand(false);
        if (sub === 'ac') return promoverAc(interaction);
        return promoverStaff(interaction);
    }
};
