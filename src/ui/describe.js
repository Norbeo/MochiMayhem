// Texte des améliorations proposées au level-up (généré à partir des données, donc toujours cohérent).
import { WEAPONS, STAT_LABELS, EVO_LEVEL } from '../data/weapons.js';
import { PASSIVES } from '../data/passives.js';
import { ic } from '../art.js';
import { t, tn } from '../core/i18n.js';

export const weaponIcon = (id, evo) => ic(`icon/w_${id}${evo ? '_evo' : ''}`);
export const passiveIcon = (id) => ic(`icon/p_${id}`);

export function weaponUpgradeText(id, level) {
  const lv = WEAPONS[id].levels;
  if (level <= 1) return t(`w.${id}.d`);
  const a = lv[level - 2];
  const b = lv[level - 1];
  const out = [];
  const seen = new Set();
  for (const k in STAT_LABELS) {
    if (!(k in b) || b[k] === a[k]) continue;
    const L = STAT_LABELS[k];
    if (seen.has(L.key)) continue;
    seen.add(L.key);
    if (L.mode === 'pct') out.push(`+${Math.round((b[k] / a[k] - 1) * 100)}% ${t(L.key)}`);
    else if (L.mode === 'pct-inv') out.push(`-${Math.round((1 - b[k] / a[k]) * 100)}% ${t(L.key)}`);
    else if (L.mode === 'plus') out.push(`+${b[k] - a[k]} ${t(L.key)}`);
    else if (L.mode === 'flag') out.push(t(L.key));
  }
  return out.join(' · ');
}

export function passiveText(id) {
  const p = PASSIVES[id];
  const v = p.fmt === 'hps' ? `+${p.per.toFixed(1)}/s` : `+${Math.round(p.per * 100)}%`;
  return `${v} ${t('p.' + p.stat)}`;
}

/** Indice d'évolution affiché sous une carte : quelle arme et quel passif vont ensemble. */
function evoHint(c, g) {
  if (!g) return '';
  if (c.kind === 'weapon') {
    const p = PASSIVES[WEAPONS[c.id].evo.with];
    return `${weaponIcon(c.id, true)} ${t('lvl.evoWith', { n: `${passiveIcon(p.id)} ${tn(p.name)}` })}`;
  }
  const w = g.p.weapons.find((x) => WEAPONS[x.id].evo.with === c.id && x.level < EVO_LEVEL);
  return w ? t('lvl.evoFor', { n: `${weaponIcon(w.id)} ${tn(WEAPONS[w.id].name)}` }) : '';
}

/** Icône et niveau de chaque arme et passif possédés (écrans de niveau et de pause). */
export function buildItems(g) {
  const items = g.p.weapons.map((w) => {
    const evo = w.level >= EVO_LEVEL;
    return { icon: weaponIcon(w.id, evo), level: evo ? 'MAX' : w.level, evo };
  });
  for (const id in g.p.passives) items.push({ icon: passiveIcon(id), level: g.p.passives[id], passive: true });
  return items;
}

/** Retourne {icon, name, desc, hint, level, isNew, evo}. */
export function describeChoice(c, g) {
  if (c.kind === 'weapon') {
    const w = WEAPONS[c.id];
    if (c.evo) return { icon: weaponIcon(c.id, true), name: tn(w.evo.name), desc: weaponUpgradeText(c.id, c.level), hint: '', level: c.level, evo: true };
    return { icon: weaponIcon(c.id), name: tn(w.name), desc: weaponUpgradeText(c.id, c.isNew ? 1 : c.level), hint: evoHint(c, g), level: c.level, isNew: c.isNew };
  }
  if (c.kind === 'passive') {
    const p = PASSIVES[c.id];
    return { icon: passiveIcon(c.id), name: tn(p.name), desc: passiveText(c.id), hint: evoHint(c, g), level: c.level, isNew: c.level === 1 };
  }
  if (c.kind === 'heal') return { icon: ic('item/heart'), name: t('lvl.heal'), desc: t('lvl.healD'), level: 0, isNew: false };
  return { icon: ic('item/coins'), name: t('lvl.coins'), desc: t('lvl.coinsD'), level: 0, isNew: false };
}
