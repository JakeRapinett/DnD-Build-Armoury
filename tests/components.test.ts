import { describe, expect, it } from 'vitest';
import { classSplitText, crestColour, crestGlyph, footerText, notesLabel, tierBadgeText } from '../src/components/card/format';

describe('card format', () => {
  it('maps primary stat to the taxonomy crest colour', () => {
    expect(crestColour('STR')).toBe('amber');
    expect(crestColour('DEX')).toBe('teal');
    expect(crestColour('INT')).toBe('blue');
    expect(crestColour('CHA')).toBe('plum');
    expect(crestColour('WIS')).toBe('green');
    expect(crestColour('??')).toBe('amber');
  });
  it('gives each stat a glyph', () => {
    expect(new Set(['STR', 'DEX', 'INT', 'CHA', 'WIS'].map(crestGlyph)).size).toBe(5);
  });
  it('formats the class split', () => {
    expect(classSplitText([{ class: 'Fighter', level: 1 }, { class: 'Wizard', subclass: 'Bladesinger', level: 'X' }])).toBe(
      'Fighter 1 / Wizard (Bladesinger) X',
    );
  });
  it('formats badge, footer and notes text', () => {
    expect(tierBadgeText({ tier: 'Tier 2', onlineLevel: 3 })).toBe('Tier 2 \u00B7 online Lv 3');
    expect(footerText({ primaryStat: 'INT', structure: 'Multiclass', casting: 'Full' })).toBe('INT \u00B7 Multiclass \u00B7 Full');
    expect(footerText({ primaryStat: 'STR', structure: 'Mono-Class', casting: 'None' })).toBe('STR \u00B7 Mono-Class');
    expect(notesLabel(1)).toBe('1 table note');
    expect(notesLabel(2)).toBe('2 table notes');
  });
});
