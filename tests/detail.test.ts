import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Markdown from '../src/components/detail/Markdown';
import DetailPanel from '../src/components/detail/DetailPanel';
import { classSpeciesText, speciesText } from '../src/components/card/format';
import sample from './fixtures/builds.sample.json';
import type { Build } from '../src/types/build';
import RandomButton from '../src/components/shell/RandomButton';
import BuildCard from '../src/components/card/BuildCard';
import { groupBuilds } from '../src/lib/group';
import { EXTERNAL_LINK, HELP_KEYS, detailSections, isTypingTarget, keyAction, portraitAlt, safeUrl, showSheetHint, trapIndex } from '../src/components/detail/logic';
import type { KeyInput } from '../src/components/detail/logic';

const base: KeyInput = { key: '', typing: false, helpOpen: false, drawerOpen: false, detailOpen: false };
const press = (o: Partial<KeyInput>) => keyAction({ ...base, ...o });
const md = (s: string) => renderToStaticMarkup(createElement(Markdown, null, s));

describe('keyAction', () => {
  it('Esc closes the topmost layer first', () => {
    expect(press({ key: 'Escape', helpOpen: true, drawerOpen: true, detailOpen: true })).toBe('closeHelp');
    expect(press({ key: 'Escape', drawerOpen: true, detailOpen: true })).toBe('closeDrawer');
    expect(press({ key: 'Escape', detailOpen: true })).toBe('closeDetail');
    expect(press({ key: 'Escape' })).toBeNull();
  });
  it('Esc works while typing; / and ? do not', () => {
    expect(press({ key: 'Escape', typing: true, detailOpen: true })).toBe('closeDetail');
    expect(press({ key: '/', typing: true })).toBeNull();
    expect(press({ key: '?', typing: true })).toBeNull();
  });
  it('/ focuses search and ? toggles help', () => {
    expect(press({ key: '/' })).toBe('focusSearch');
    expect(press({ key: '?' })).toBe('toggleHelp');
  });
  it('ignores browser shortcuts', () => {
    expect(press({ key: '/', ctrlKey: true })).toBeNull();
    expect(press({ key: 'Escape', metaKey: true, detailOpen: true })).toBeNull();
  });
  it('detects typing targets', () => {
    expect(isTypingTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe('trapIndex', () => {
  it('wraps at both ends and otherwise defers', () => {
    expect(trapIndex(2, 3, false)).toBe(0);
    expect(trapIndex(0, 3, true)).toBe(2);
    expect(trapIndex(1, 3, false)).toBeNull();
    expect(trapIndex(-1, 3, false)).toBe(0);
    expect(trapIndex(-1, 3, true)).toBe(2);
    expect(trapIndex(0, 0, false)).toBeNull();
  });
});

describe('links', () => {
  it('external links open in a new tab without opener', () => {
    expect(EXTERNAL_LINK).toEqual({ target: '_blank', rel: 'noopener noreferrer' });
  });
  it('safeUrl allows http(s), mailto, hash, relative; blocks other schemes', () => {
    for (const u of ['https://a.test/x', 'http://a.test', 'mailto:a@b.test', '#x', 'pdfs/a.pdf']) expect(safeUrl(u)).toBe(u);
    for (const u of ['javascript:alert(1)', ' JaVaScript:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x']) expect(safeUrl(u)).toBe('');
  });
});

describe('Markdown', () => {
  it('renders a GFM table', () => {
    expect(md('| Lv | Gain |\n|---|---|\n| 3 | Spell |')).toContain('<table>');
  });
  it('does not render raw HTML', () => {
    const out = md('hi <script>alert(1)</script> <img src=x onerror=alert(1)>');
    expect(out).not.toContain('<script');
    expect(out).not.toContain('<img');
  });
  it('drops javascript: hrefs', () => {
    const out = md('[x](javascript:alert(1))');
    expect(out).not.toContain('javascript:');
    expect(out).not.toContain('<a');
  });
  it('opens real links in a new tab with noopener', () => {
    const out = md('[d](https://www.dndbeyond.com/x)');
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer"');
  });
});

describe('detailSections (R5)', () => {
  const full = {
    pitch: 'p', signatureMoment: 'm', signatureKit: '- k', coreLoop: 'c',
    milestones: 'ms', partySynergy: '- s', weaknesses: '- w',
  };
  it('lists sections in the v2 order with the new headings', () => {
    expect(detailSections(full).map((s) => s.title)).toEqual([
      'Pitch', 'Signature Moment', 'Signature Kit', 'Core Loop', 'Key Milestones', 'Party Synergy', 'Weaknesses & watch-outs',
    ]);
    expect(detailSections(full).find((s) => s.key === 'signatureMoment')?.style).toBe('moment');
  });
  it('omits empty and whitespace-only sections', () => {
    const out = detailSections({ ...full, signatureMoment: '', signatureKit: '  \n', coreLoop: '', partySynergy: '' });
    expect(out.map((s) => s.key)).toEqual(['pitch', 'milestones', 'weaknesses']);
  });
  it('keeps Pitch only when everything else is empty', () => {
    const e = { pitch: 'p', signatureMoment: '', signatureKit: '', coreLoop: '', milestones: '', partySynergy: '', weaknesses: '' };
    expect(detailSections(e).map((s) => s.key)).toEqual(['pitch']);
  });
});

describe('recommended magic items (R11)', () => {
  const full = {
    pitch: 'p', signatureMoment: 'm', signatureKit: '- k', coreLoop: 'c',
    milestones: 'ms', partySynergy: '- s', weaknesses: '- w', recommendedMagicItems: '- **Rare:** *x*',
  };
  it('comes after Weaknesses and is omitted when absent or blank', () => {
    const t = detailSections(full).map((s) => s.title);
    expect(t[t.length - 1]).toBe('Recommended Magic Items');
    expect(t.indexOf('Recommended Magic Items')).toBe(t.indexOf('Weaknesses & watch-outs') + 1);
    const { recommendedMagicItems: _drop, ...none } = full;
    expect(detailSections(none).some((s) => s.key === 'recommendedMagicItems')).toBe(false);
    expect(detailSections({ ...full, recommendedMagicItems: ' \n' }).some((s) => s.key === 'recommendedMagicItems')).toBe(false);
  });
  it('panel renders it between weaknesses and table notes, with markdown and no raw HTML', () => {
    const b = { ...sample.builds[0], recommendedMagicItems: '- **Rare:** *Cloak* <script>alert(1)</script>' } as Build;
    const out = renderToStaticMarkup(createElement(DetailPanel, { build: b, onClose: () => {} }));
    expect(out.indexOf('Weaknesses &amp; watch-outs')).toBeLessThan(out.indexOf('Recommended Magic Items'));
    expect(out.indexOf('Recommended Magic Items')).toBeLessThan(out.indexOf('Table notes (check with your DM)'));
    expect(out).toContain('<strong>Rare:</strong>');
    expect(out).toContain('<em>Cloak</em>');
    expect(out).not.toContain('<script>');
  });
  it('panel omits the heading for builds without it', () => {
    const { recommendedMagicItems: _d, ...rest } = sample.builds[0] as Build;
    const out = renderToStaticMarkup(createElement(DetailPanel, { build: rest as Build, onClose: () => {} }));
    expect(out).not.toContain('Recommended Magic Items');
  });
});

describe('sheet hint and species line (R5)', () => {
  it('shows the hint only when a link exists and the sheet is private', () => {
    expect(showSheetHint({ dndbeyondUrl: 'https://www.dndbeyond.com/x', sheetPublic: false })).toBe(true);
    expect(showSheetHint({ dndbeyondUrl: 'https://www.dndbeyond.com/x', sheetPublic: true })).toBe(false);
    expect(showSheetHint({ dndbeyondUrl: undefined, sheetPublic: false })).toBe(false);
  });
  it('appends background after species only when present', () => {
    expect(speciesText({ species: 'Elf' })).toBe('Elf');
    expect(speciesText({ species: 'Elf', background: 'Scribe (Skilled)' })).toBe('Elf \u00B7 Scribe (Skilled)');
    expect(classSpeciesText({ classes: [{ class: 'Fighter', level: 1 }], species: 'Elf', background: 'Sage' })).toBe('Fighter 1 \u00B7 Elf \u00B7 Sage');
  });
});

describe('DetailPanel render (R5)', () => {
  const base = { ...sample.builds[0] } as Build;
  const html = (b: Build) => renderToStaticMarkup(createElement(DetailPanel, { build: b, onClose: () => {} }));
  it('renders table notes and weaknesses under different headings', () => {
    const out = html(base);
    expect(out).toContain('Table notes (check with your DM)');
    expect(out).toContain('Weaknesses &amp; watch-outs');
    expect(out.indexOf('Signature Moment')).toBeLessThan(out.indexOf('Core Loop'));
    expect(out.indexOf('Party Synergy')).toBeLessThan(out.indexOf('Weaknesses'));
  });
  it('hides the D&D Beyond button without a url and shows background', () => {
    const noUrl = { ...base, dndbeyondUrl: undefined } as Build;
    expect(html(noUrl)).not.toContain('Open D&amp;D Beyond');
    expect(html(base)).toContain('Open D&amp;D Beyond');
    expect(html(base)).toContain('Placeholder background (Skilled)');
  });
});

describe('character profile (R17)', () => {
  const plain = sample.builds[1] as Build; // no image, no characterName, no backstory
  const rich = sample.builds.find((b) => b.id === 'profile-sample-summoner') as Build;
  const html = (b: Build) => renderToStaticMarkup(createElement(DetailPanel, { build: b, onClose: () => {} }));
  const card = (b: Build) => renderToStaticMarkup(createElement(BuildCard, { build: b, selected: false, repeated: false, onSelect: () => {} }));

  it('portraitAlt prefers imageAlt, then the character name, then the build name', () => {
    expect(portraitAlt({ name: 'B', characterName: 'C', imageAlt: 'Custom' })).toBe('Custom');
    expect(portraitAlt({ name: 'B', characterName: 'C' })).toBe('Portrait of C');
    expect(portraitAlt({ name: 'B' })).toBe('Portrait of B');
    expect(portraitAlt({ name: 'B', imageAlt: '  ' })).toBe('Portrait of B');
  });
  it('panel shows art, subtitle and a collapsed backstory last when set', () => {
    const out = html(rich);
    expect(out).toContain('detail-head has-art');
    expect(out).toContain('alt="SAMPLE alt text for the portrait"');
    expect(out).toContain('<p class="detail-charname">SAMPLE Character Name</p>');
    expect(out).toContain('<h2 id="detail-title">Profile Sample Summoner</h2>');
    expect(out.indexOf('detail-art')).toBeLessThan(out.indexOf('detail-head-main'));
    expect(out).toMatch(/<details class="detail-backstory"><summary><h3>Backstory<\/h3><\/summary>/);
    expect(out).not.toMatch(/<details[^>]* open/);
    expect(out.indexOf('Pitch')).toBeLessThan(out.indexOf('Backstory'));
    expect(out.lastIndexOf('<details')).toBeGreaterThan(out.lastIndexOf('<section'));
    expect(out).toContain('<strong>bold</strong>');
    expect(out).not.toContain('<script>'); // markdown renderer, no raw HTML
  });
  it('falls back to the default alt text when imageAlt is absent', () => {
    const { imageAlt: _a, ...noAlt } = rich;
    expect(html(noAlt as Build)).toContain('alt="Portrait of SAMPLE Character Name"');
  });
  it('panel is unchanged for a build with none of the three', () => {
    const out = html(plain);
    expect(out).not.toContain('has-art');
    expect(out).not.toContain('detail-art');
    expect(out).not.toContain('detail-charname');
    expect(out).not.toContain('<details');
    expect(out).not.toContain('Backstory');
  });
  it('omits the backstory block when blank', () => {
    expect(html({ ...rich, backstory: ' \n' } as Build)).not.toContain('<details');
  });
  it('card shows the character name only when set, and the build name stays the title', () => {
    expect(card(rich)).toContain('<span class="card-charname">SAMPLE Character Name</span>');
    expect(card(rich)).toContain('<span class="card-name">Profile Sample Summoner</span>');
    expect(card(plain)).not.toContain('card-charname');
  });
  it('A-Z sort is by build name, not character name', () => {
    const a = { ...plain, id: 'a', name: 'Alpha', characterName: 'Zed' } as Build;
    const b = { ...plain, id: 'b', name: 'Beta', characterName: 'Aaron' } as Build;
    const shelf = groupBuilds([b, a], 'none')[0];
    expect(shelf.entries.map((e) => e.build.id)).toEqual(['a', 'b']);
  });
});

describe('random shortcut and button', () => {
  it('r opens a random build, but not while typing, in help, or with modifiers', () => {
    expect(press({ key: 'r' })).toBe('randomBuild');
    expect(press({ key: 'r', typing: true })).toBeNull();
    expect(press({ key: 'r', helpOpen: true })).toBeNull();
    expect(press({ key: 'r', ctrlKey: true })).toBeNull();
  });
  it('is listed in the shortcuts help', () => {
    expect(HELP_KEYS.some((k) => k.keys === 'r')).toBe(true);
  });
  it('renders an accessible, disabled-when-empty button', () => {
    const html = (disabled: boolean) => renderToStaticMarkup(createElement(RandomButton, { disabled, onPick: () => {} }));
    expect(html(false)).toContain('aria-label="Random build"');
    expect(html(false)).toContain('title=');
    expect(html(false)).not.toContain('disabled');
    expect(html(true)).toContain('disabled');
  });
});
