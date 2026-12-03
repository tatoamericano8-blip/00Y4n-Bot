import { EmbedBuilder } from 'discord.js';
import { PRIMARIO } from '../../utils/colores.js';
import { E } from '../emojis.js';

/**
 * Vehículos restringidos por Tier (revamp SWFL)
 * Tier 3 = +2 boost · Tier 2 = 2 boost · Tier 1 = 1 boost
 * Limitados (marcados) se pueden usar sin tier.
 */
export default {
  id: 'vehiculos-restringidos',
  label: 'Vehículos restringidos (RP)',
  description: 'Lista de vehículos por Tier y permitidos en sesiones de Roleplay',

  build() {
    const e1 = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setTitle(`${E.auto || '🚗'} Vehículos restringidos en Roleplay — 00Y4n`)
      .setDescription(
        [
          `${E.dot} Clasificación por **Tier** (boost).`,
          `**Tier 3** = más exclusivo · **Tier 1** = el más accesible dentro de los restringidos.`,
          ``,
          `${E.flecha} **Tier 3 — Hyper / Super exclusivo** *(solo con +2 boost)*`,
          `• Italica Asturcon / Asturcon Leggrezza / Vespertilio / Vespertilio Corsa / Velocità / Volpe`,
          `• Endrratti 950F`,
          `• Stratton Corsair SR6 / SR6 Blackstar / SR6 Track Pack / Corsair Blackstar / **Corsair Solare**`,
          `• Spritzer Cavalo GTR / Cavalo GTR Aero / 900 Cavalo / 900 Speed / GT9 / GT9 ZA / Cavalo`,
          `• Bayerlein 630W GTB / 630XL GTB / 630S GTB`,
          `• APX Magnus Spec3`,
          `• Dayton Striker / Striker Widebody`,
          `• Lemille Lecour Lumiere`,
          `• **York Prototype 70**`,
          `• Dallinger S1 / XP ${E.menos || '—'} *Limitado: se puede usar sin Tier*`,
          ``,
          `${E.flecha} **Tier 2 — Deportivos altos / Widebody** *(2 boost)*`,
          `• Stratton Corsair (base) / Stallion / Stallion ST / Stallion STX`,
          `• Dayton Contender / Contender RXT / Contender Widebody / Manta / Manta R`,
          `• York Y-70 / Allison-Magnus 420R`,
          `• Masaki Hikari / Canuple`,
          `• Shinrai Calyx`,
          `• Carlton Regency Sport`,
          `• Daisen Oni / Serra / 160JZ`,
          `• Zouka K3 TS`,
          `• Tatsuma Aero Racetech / Imperia Racetech`,
          `• Caldera Vallier-T / Vallier-T Obsidian`,
          `• Plywood Bovina Six Shooter`
        ].join('\n')
      );

    const e2 = new EmbedBuilder()
      .setColor(PRIMARIO)
      .setDescription(
        [
          `${E.flecha} **Tier 1 — Deportivos / premium** *(1 boost)*`,
          `• Stratton Ridge / Summit / Summit LX`,
          `• York Magnus (deportivas) / Warden Razor`,
          `• Hessen R2 / R3 / R4 (sport) / G5 R`,
          `• Shinrai Coupe / Veltor IV`,
          `• Tatsuma Roadster / Aero ST / Fish`,
          `• Spritzer Reisewagen (uso deportivo)`,
          `• Bayerlein 430W Classic (uso performance)`,
          ``,
          `${E.tilde || '✅'} **Permitidos en Roleplay (sin Tier)**`,
          `Uso libre si no rompen realismo ni normas del host.`,
          ``,
          `**Sedanes / daily**`,
          `• Stratton Sterling LX, Transit, Outlander, D120 (normal / Workline / Clubsport civil)`,
          `• Hessen R3 / R4 Estate (uso normal)`,
          `• York Magnus (normal), Warden Crew / base`,
          `• Daisen 300C, Araski Oni (calmado)`,
          `• Masaki Momoka · Plywood Bovina (civil) · Kazuno Strata · Akimura Zeta MS`,
          ``,
          `**Utilitarios / trabajo**`,
          `• Dayton Passenger Van, Panel Van, Box Van`,
          `• York Sentinel XL / Rattler (civil)`,
          `• Terra Appalachian Outlaw, Brawler, Rancher (civil, sin FRP)`,
          `• Shinrai Bruiser XT (civil) · Ton Whirlpool / Monsoon`,
          `• Stratton D120 Big Sur (utilitario)`,
          ``,
          `${E.warn || '⚠️'} **Reglas rápidas**`,
          `1. Sin Tier → se puede usar en RP.`,
          `2. Tier 1 / 2 / 3 → solo con el **boost** correspondiente o autorización del host.`,
          `3. Motos, karts, limusinas e hyper sin permiso siguen restringidos.`,
          `4. El host puede restringir cualquier vehículo si genera FRP o rompe el ambiente.`,
          `5. Limitados marcados (ej. Dallinger) se pueden usar **sin** Tier.`
        ].join('\n')
      )
      .setFooter({ text: 'Southwest Florida Comunidad 00Y4n ™' });

    return { embeds: [e1, e2] };
  }
};
