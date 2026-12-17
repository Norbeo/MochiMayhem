// Texte des améliorations proposées au level-up (généré à partir des données, donc toujours cohérent).
import { WEAPONS, STAT_LABELS } from '../data/weapons.js';
import { PASSIVES } from '../data/passives.js';
import { t } from '../core/i18n.js';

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

/** Retourne {icon, name, desc, level, isNew}. */
export function describeChoice(c) {
  if (c.kind === 'weapon') {
    const w = WEAPONS[c.id];
    return { icon: w.icon, name: w.name, desc: weaponUpgradeText(c.id, c.level), level: c.level, isNew: c.level === 1 };
  }
  if (c.kind === 'passive') {
    const p = PASSIVES[c.id];
    return { icon: p.icon, name: p.name, desc: passiveText(c.id), level: c.level, isNew: c.level === 1 };
  }
  if (c.kind === 'heal') return { icon: '🍰', name: t('lvl.heal'), desc: t('lvl.healD'), level: 0, isNew: false };
  return { icon: '👛', name: t('lvl.coins'), desc: t('lvl.coinsD'), level: 0, isNew: false };
}
