import {
  SlashCommandBuilder, EmbedBuilder, ActionRowBuilder,
  ButtonBuilder, ButtonStyle, MessageFlags
} from 'discord.js';
import { getFromDb } from '../../utils/database.js';
import { E } from '../../config/emojis.js';

export const ROL_PERMISO_NAUTICO = '1582587593931886753';
const PREGUNTAS = [
  { q: 'Antes de salir con un tráiler, ¿qué debés comprobar?', o: ['Que la carga esté bien asegurada y el enganche correctamente conectado', 'Que el tráiler sea más rápido que el vehículo', 'Que las luces estén apagadas'], a: 0 },
  { q: '¿Cómo debés conducir al remolcar un tráiler?', o: ['Acelerando y frenando bruscamente', 'Con mayor distancia de seguridad y maniobras suaves', 'Pegado al vehículo de adelante'], a: 1 },
  { q: '¿Qué debés hacer al maniobrar marcha atrás con un tráiler?', o: ['Hacerlo rápidamente', 'Girar bruscamente', 'Avanzar despacio y comprobar el espacio alrededor'], a: 2 },
  { q: 'Antes de navegar, ¿qué es importante verificar?', o: ['Clima, condiciones del agua y equipo de seguridad', 'Únicamente la velocidad máxima', 'Solo el combustible'], a: 0 },
  { q: 'Si las condiciones del agua o del clima se vuelven peligrosas, ¿qué corresponde?', o: ['Continuar para llegar rápido', 'Regresar o buscar un lugar seguro y detener la navegación', 'Acercarse a otras embarcaciones'], a: 1 }
];

global.permisosNauticosActivos = global.permisosNauticosActivos || new Map();

function vistaPregunta(userId, data) {
  const p = data.preguntas[data.i];
  const letras = ['A', 'B', 'C'];
  const embed = new EmbedBuilder()
    .setColor('#8ae6fa')
    .setTitle(`Evaluación — Permiso para Traileres y Barcos (${data.i + 1}/${data.preguntas.length})`)
    .setDescription(`**${p.q}**\n\n${p.o.map((op, i) => `**${letras[i]})** ${op}`).join('\n')}`)
    .setFooter({ text: 'Aprobás con 4 respuestas correctas de 5.' });
  const row = new ActionRowBuilder().addComponents(...letras.map((l, i) =>
    new ButtonBuilder().setCustomId(`permiso_nautico:${userId}:${data.i}:${i}`).setLabel(l).setStyle(ButtonStyle.Secondary)
  ));
  return { embeds: [embed], components: [row] };
}

export default {
  data: new SlashCommandBuilder()
    .setName('permiso-nautico')
    .setDescription('Evaluación para obtener el permiso de trailer y barcos')
    .addSubcommand(s => s.setName('examen').setDescription('Rendir la evaluación del permiso náutico')),
  async execute(interaction) {
    const userId = interaction.user.id;
    const sub = interaction.options.getSubcommand();
    if (sub !== 'examen') return;
    if (interaction.member.roles.cache.has(ROL_PERMISO_NAUTICO)) {
      return interaction.reply({ content: `${E.tilde || '✅'} Ya tenés el permiso asignado.`, flags: MessageFlags.Ephemeral });
    }
    const comprado = await getFromDb(`tienda:permiso-nautico:${userId}`, false);
    if (!comprado) {
      return interaction.reply({
        content: `${E.cruz || '❌'} Primero comprá **Permiso para Traileres y Barcos** en \`/tienda abrir\` → **Permisos y Seguros** por **$9.350**.`,
        flags: MessageFlags.Ephemeral
      });
    }
    if (global.permisosNauticosActivos.has(userId)) {
      return interaction.reply({ content: 'Ya tenés una evaluación en curso. Terminá la que está abierta.', flags: MessageFlags.Ephemeral });
    }
    const preguntas = [...PREGUNTAS].sort(() => Math.random() - 0.5);
    const data = { preguntas, i: 0, correctas: 0 };
    global.permisosNauticosActivos.set(userId, data);
    return interaction.reply({
      content: 'Leé cada pregunta y elegí una opción. La evaluación es necesaria para recibir el rol.',
      ...vistaPregunta(userId, data),
      flags: MessageFlags.Ephemeral
    });
  }
};

export { vistaPregunta };
