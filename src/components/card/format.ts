import { assetUrl } from '../../lib/assets';
import { taxonomy } from '../../lib/taxonomy';
import type { Build, ClassSplit } from '../../types/build';

export type CrestColour = 'amber' | 'teal' | 'blue' | 'plum' | 'green';

const GLYPHS: Record<string, string> = {
  STR: '\u2694',
  DEX: '\u2736',
  INT: '\u2726',
  CHA: '\u2756',
  WIS: '\u25C8',
};

/** Crest tint for a primary stat, from taxonomy.json crestColours. Unknown stats fall back to amber. */
export function crestColour(stat: string): CrestColour {
  const c = (taxonomy.crestColours as Record<string, string>)[stat];
  return (c as CrestColour) ?? 'amber';
}

export function crestGlyph(stat: string): string {
  return GLYPHS[stat] ?? '\u2726';
}

/** "Fighter 1 / Wizard (Bladesinger) X". Level X means flexible. */
export function classSplitText(classes: readonly ClassSplit[]): string {
  return classes
    .map((c) => `${c.class}${c.subclass ? ` (${c.subclass})` : ''} ${c.level}`)
    .join(' / ');
}

/** "species · background", background only when present. */
export function speciesText(b: Pick<Build, 'species' | 'background'>): string {
  return b.background ? `${b.species} \u00B7 ${b.background}` : b.species;
}

export function classSpeciesText(b: Pick<Build, 'classes' | 'species' | 'background'>): string {
  return `${classSplitText(b.classes)} \u00B7 ${speciesText(b)}`;
}

export function tierBadgeText(b: Pick<Build, 'tier' | 'onlineLevel'>): string {
  return `${b.tier} \u00B7 online Lv ${b.onlineLevel}`;
}

/** Footer left text. Casting "None" shows no mark. */
export function footerText(b: Pick<Build, 'primaryStat' | 'structure' | 'casting'>): string {
  return [b.primaryStat, b.structure, b.casting === 'None' ? null : b.casting].filter(Boolean).join(' \u00B7 ');
}

/** Card excerpt of a markdown pitch: drops emphasis and code marks, keeps link text. */
export function plainText(md: string): string {
  return md
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function notesLabel(n: number): string {
  return `${n} table ${n === 1 ? 'note' : 'notes'}`;
}

export function cardImageUrl(b: Pick<Build, 'image'>): string | null {
  return b.image ? assetUrl(b.image.card) : null;
}
