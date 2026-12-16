import { EmbedBuilder } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';

/**
 * Clasificación de vehículos para sesiones RP 00Y4n.
 * No manejables: prohibidos para todos, incluso boosters.
 * Restringidos: acceso regular con 2 boosts.
 * Baneados: excepción solicitada por boosters de 1 boost y aprobada por Host.
 */
export default {
  id: 'vehiculos-restringidos',
  label: 'Vehículos restringidos (RP)',
  description: 'Vehículos no manejables, restringidos (2 Boost) y baneados (1 Boost)',

  build() {
    const noManejables = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.cruz || '⛔'} Vehículos no manejables — 00Y4n`)
      .setDescription([
        '**Prohibidos en todas las sesiones, sin excepción por Boost.**',
        'Son modelos de rendimiento extremo o configuración demasiado deportiva para el estándar de conducción que buscamos en Roleplay.',
        '',
        '• Italica Vespertilio',
        '• Italica Velocità',
        '• Italica Asturcon',
        '• Italica Asturcon Leggrezza',
        '• Italica Vespertilio Corsa',
        '• Spritzer Cavalo GTR',
        '• Spritzer Cavalo GTR Aero',
        '• Spritzer 900 Cavalo',
        '• Spritzer 900 Speed',
        '• Spritzer GT9',
        '• Spritzer GT9 ZA',
        '• Stratton Corsair SR6',
        '• Stratton Corsair SR6 Blackstar',
        '• Stratton Corsair SR6 Track Pack',
        '• Dayton Striker',
        '• Dayton Striker Widebody',
        '',
        '-# La lista puede ser revisada por el Equipo de Propietarios si cambia el balance del juego.'
      ].join('\n'));

    const restringidos = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.warn || '⚠️'} Vehículos restringidos — Tier 2 (2 Boost)`)
      .setDescription([
        '**Disponibles para miembros con 2 Boost activos.**',
        'El beneficio permite utilizar estos modelos durante sesiones RP, siempre respetando las normas de conducción y las indicaciones del Host.',
        '',
        '• Endrratti 950F',
        '• Stratton Corsair (base) / Corsair Blackstar / Corsair Solare',
        '• Bayerlein 630W GTB / 630XL GTB / 630S GTB',
        '• APX Magnus Spec3',
        '• Lemille Lecour Lumiere',
        '• York Prototype 70',
        '• Dayton Contender / Contender RXT / Contender Widebody',
        '• Dayton Manta / Manta R',
        '• York Y-70 / Allison-Magnus 420R',
        '• Masaki Hikari / Canuple',
        '• Shinrai Calyx',
        '• Carlton Regency Sport',
        '• Daisen Oni / Serra / 160JZ',
        '• Zouka K3 TS',
        '• Tatsuma Aero Racetech / Imperia Racetech',
        '• Caldera Vallier-T / Vallier-T Obsidian',
        '• Plywood Bovina Six Shooter',
        '',
        '-# El Host puede limitar cualquier vehículo si afecta el desarrollo de la sesión.'
      ].join('\n'));

    const baneados = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.lock || '🔒'} Vehículos baneados — Tier 1 (1 Boost)`)
      .setDescription([
        '**El beneficio de 1 Boost permite solicitar una excepción al Host.**',
        'No habilita el vehículo automáticamente: se debe pedir autorización antes de utilizarlo. El Host puede aprobar o rechazar la solicitud según la sesión.',
        '',
        '• Stratton Ridge / Summit / Summit LX',
        '• York Magnus (versiones deportivas) / Warden Razor',
        '• Hessen R2 / R3 / R4 Sport / G5 R',
        '• Shinrai Coupe / Veltor IV',
        '• Tatsuma Roadster / Aero ST / Fish',
        '• Spritzer Reisewagen (configuración deportiva)',
        '• Bayerlein 430W Classic (configuración performance)',
        '• Dallinger S1 / XP',
        '',
        '**Importante**',
        '• Los vehículos de la categoría *No manejables* nunca pueden solicitarse mediante Boost.',
        '• La aprobación es válida únicamente para la sesión indicada.',
        '• El Host puede retirar la autorización si el uso genera FRP o perjudica el roleplay.',
        '',
        '-# Southwest Florida Comunidad 00Y4n ™'
      ].join('\n'));

    return { embeds: [noManejables, restringidos, baneados] };
  }
};
