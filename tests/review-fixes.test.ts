import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Markdown from '../src/components/detail/Markdown';
import { encodePath, fullImageUrl, keyAction, pdfHref } from '../src/components/detail/logic';
import { loadBuilds } from '../src/lib/data';
import sample from './fixtures/builds.sample.json';
import type { BuildsFile } from '../src/types/build';

const md = (s: string) => renderToStaticMarkup(createElement(Markdown, null, s));

describe('M1 loadBuilds', () => {
  it('returns an empty schema-1 file when nothing is generated', () => {
    expect(loadBuilds({}, {})).toEqual({ schema: 1, builds: [] });
  });
  it('prefers the generated file over the sample', () => {
    const gen = { schema: 1, builds: [] } as BuildsFile;
    expect(loadBuilds({ a: gen }, { b: sample as unknown as BuildsFile })).toBe(gen);
  });
});

describe('S1 path encoding', () => {
  it('escapes # and ? per segment and keeps slashes', () => {
    expect(encodePath('pdfs/Foo #1?.pdf')).toBe('pdfs/Foo%20%231%3F.pdf');
    expect(pdfHref('pdfs/Foo #1.pdf')).toMatch(/pdfs\/Foo%20%231\.pdf$/);
    expect(fullImageUrl({ image: { card: 'art/a b-card.webp', full: 'art/a b-full.webp', alt: '' } } as never)).toMatch(/art\/a%20b-full\.webp$/);
  });
});

describe('S2 anchor links', () => {
  it('renders # links as plain text and keeps external links', () => {
    const html = md('[jump](#foo) and [site](https://example.org)');
    expect(html).not.toContain('href="#foo"');
    expect(html).toContain('jump');
    expect(html).toContain('href="https://example.org"');
  });
});

describe('N6 tables', () => {
  it('wraps a table in a scroll div', () => {
    expect(md('| a |\n| - |\n| b |')).toContain('<div class="table-scroll"><table>');
  });
});

describe('N4 help modal', () => {
  const base = { key: '/', typing: false, helpOpen: true, drawerOpen: false, detailOpen: false };
  it('does not focus search behind the help modal', () => {
    expect(keyAction(base)).toBeNull();
    expect(keyAction({ ...base, key: '?' })).toBe('toggleHelp');
  });
});

import { plainText } from '../src/components/card/format';

describe('R6 card pitch excerpt', () => {
  it('strips markdown marks so the card shows plain text', () => {
    expect(plainText('weaves *Vex*, **Nick** and 27.0 [DDB](https://x.test)')).toBe('weaves Vex, Nick and 27.0 DDB');
  });
});
