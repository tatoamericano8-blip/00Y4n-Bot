import { EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { discordToRoblox, obtenerUsuarioRoblox, tieneApiKeyBloxlink } from './gestorBloxlink.js';
import { ROL_CIUDADANO, ROL_NO_VERIFICADO } from './limpiarNoVerificado.js';
import { COLORES } from './colores.js';

export function embedAyudaBloxlink() {
  return new EmbedBuilder()
    .setColor(COLORES.info)
    .setTitle('Cómo vincular tu Roblox')
    .setDescription(
      [
        'Se usa Bloxlink. El bot de 00Y4n solo lee esa vinculación y te da el rol.',
        '',
        '**Pasos**',
        '1. Abrí [blox.link](https://blox.link) e iniciá sesión con **esta** cuenta de Discord.',
        '2. Entrá a **Verification** y elegí **Southwest Florida 00Y4n**.',
        '3. Vinculá tu Roblox. Puede ser desde el juego o con el código del perfil.',
        '4. Volvé a este canal y apretá **Verificar con Bloxlink**.',
        '',
        'Si ya estabas vinculado, al entrar el rol **Ciudadano** llega solo. No hace falta apretar nada.',
        'El apodo del servidor queda con tu **usuario** de Roblox, no con el nombre visible.',
        '',
        'Si Bloxlink no carga, esperá un minuto y reintentá. La página de ayuda es [blox.link/support](https://blox.link/support). Si sigue igual, abrí un ticket.'
      ].join('\n')
    )
    .setFooter({ text: '00Y4n · Verificación con Bloxlink' });
}

/**
 * Da Ciudadano, saca No Verificado y deja el apodo en el usuario de Roblox.
 * No saca el rol si Bloxlink no responde: un corte de la API no bloquea a nadie.
 */
export async function aplicarVerificacionBloxlink(member) {
  if (!member?.guild || member.user?.bot) return { ok: false, reason: 'bot' };
  if (!tieneApiKeyBloxlink()) return { ok: false, reason: 'missing_api_key' };

  const lookup = await discordToRoblox(member.guild.id, member.id);
  if (!lookup.ok) return lookup;

  const roblox = await obtenerUsuarioRoblox(lookup.robloxId);
  const usuario = String(roblox?.name || lookup.robloxId).slice(0, 32);

  const guild = member.guild;
  const rol =
    guild.roles.cache.get(ROL_CIUDADANO) ||
    (await guild.roles.fetch(ROL_CIUDADANO).catch(() => null));
  if (!rol) return { ok: false, reason: 'sin_rol' };

  const me = guild.members.me || (await guild.members.fetchMe().catch(() => null));
  if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return { ok: false, reason: 'sin_permiso' };
  }
  if (rol.position >= me.roles.highest.position) {
    return { ok: false, reason: 'jerarquia' };
  }

  const yaTenia = member.roles.cache.has(ROL_CIUDADANO);
  if (!yaTenia) {
    await member.roles.add(rol, 'Verificación Bloxlink (00Y4n)');
  }

  const rolNo =
    guild.roles.cache.get(ROL_NO_VERIFICADO) ||
    guild.roles.cache.find((r) => r.name.toLowerCase() === 'no verificado');
  if (rolNo && member.roles.cache.has(rolNo.id) && rolNo.position < me.roles.highest.position) {
    await member.roles.remove(rolNo, 'Verificación Bloxlink (00Y4n)').catch(() => null);
  }

  let apodo = false;
  let apodoError = null;
  if (!me.permissions.has(PermissionFlagsBits.ManageNicknames)) {
    apodoError = 'permiso';
  } else if (!member.manageable || member.id === guild.ownerId) {
    apodoError = 'jerarquia';
  } else if (member.nickname !== usuario) {
    try {
      await member.setNickname(usuario, 'Verificación Bloxlink · usuario de Roblox');
      apodo = true;
    } catch (error) {
      apodoError = error?.message || 'no';
    }
  }

  return {
    ok: true,
    estado: yaTenia ? 'ya' : 'nuevo',
    robloxId: lookup.robloxId,
    usuario,
    apodo,
    apodoError
  };
}
