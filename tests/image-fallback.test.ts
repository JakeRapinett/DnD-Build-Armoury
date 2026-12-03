import { describe, expect, it } from 'vitest';
import { imageUsable } from '../src/components/card/useImageOk';

describe('imageUsable', () => {
  it('is false without a URL', () => expect(imageUsable(null, null)).toBe(false));
  it('is true for a URL that has not failed', () => expect(imageUsable('/a.webp', null)).toBe(true));
  it('is false once that URL has failed', () => expect(imageUsable('/a.webp', '/a.webp')).toBe(false));
  it('resets when the URL changes', () => expect(imageUsable('/b.webp', '/a.webp')).toBe(true));
});
