import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Markdown from '../src/components/detail/Markdown';
import { EXTERNAL_LINK, isTypingTarget, keyAction, safeUrl, trapIndex } from '../src/components/detail/logic';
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
