import { assetUrl } from '../../lib/assets';
import type { Build } from '../../types/build';

const SAFE_PROTOCOL = /^(https?:|mailto:)/i;

/** Allow only http(s), mailto, hash and relative links. Everything else (javascript:, data:, vbscript:) becomes ''. */
export function safeUrl(url: string): string {
  const u = url.trim();
  // Control characters and whitespace inside the scheme are a classic filter bypass.
  // eslint-disable-next-line no-control-regex
  const compact = u.replace(/[\u0000-\u0020]/g, '');
  if (SAFE_PROTOCOL.test(compact)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(compact)) return '';
  return u;
}

/** Attributes for a link that opens in a new tab. */
export const EXTERNAL_LINK = { target: '_blank', rel: 'noopener noreferrer' } as const;

/** Encode each path segment, so # and ? in a file name stay part of the path (R2 S1). */
export function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

export function pdfHref(file: string): string {
  return assetUrl(encodePath(file));
}

export function fullImageUrl(b: Pick<Build, 'image'>): string | null {
  return b.image ? assetUrl(encodePath(b.image.full)) : null;
}

/** Alt text for the portrait: the author's image_alt, else "Portrait of <character name or build name>". */
export function portraitAlt(b: Pick<Build, 'name' | 'characterName' | 'imageAlt'>): string {
  return b.imageAlt?.trim() || `Portrait of ${b.characterName || b.name}`;
}

export type SectionStyle = 'text' | 'moment';

export interface DetailSection {
  key: 'pitch' | 'signatureMoment' | 'signatureKit' | 'coreLoop' | 'milestones' | 'partySynergy' | 'weaknesses' | 'recommendedMagicItems';
  title: string;
  text: string;
  style: SectionStyle;
}

type SectionSource = Pick<Build, 'pitch' | 'signatureMoment' | 'signatureKit' | 'coreLoop' | 'milestones' | 'partySynergy' | 'weaknesses'> & { recommendedMagicItems?: string };

/** Body sections in display order. Empty or whitespace-only sections are left out. */
export function detailSections(b: SectionSource): DetailSection[] {
  const all: DetailSection[] = [
    { key: 'pitch', title: 'Pitch', text: b.pitch, style: 'text' },
    { key: 'signatureMoment', title: 'Signature Moment', text: b.signatureMoment, style: 'moment' },
    { key: 'signatureKit', title: 'Signature Kit', text: b.signatureKit, style: 'text' },
    { key: 'coreLoop', title: 'Core Loop', text: b.coreLoop, style: 'text' },
    { key: 'milestones', title: 'Key Milestones', text: b.milestones, style: 'text' },
    { key: 'partySynergy', title: 'Party Synergy', text: b.partySynergy, style: 'text' },
    { key: 'weaknesses', title: 'Weaknesses & watch-outs', text: b.weaknesses, style: 'text' },
    { key: 'recommendedMagicItems', title: 'Recommended Magic Items', text: b.recommendedMagicItems ?? '', style: 'text' },
  ];
  return all.filter((s) => (s.text ?? '').trim() !== '');
}

/** The D&D Beyond hint only makes sense when there is a link to hint about. */
export function showSheetHint(b: Pick<Build, 'dndbeyondUrl' | 'sheetPublic'>): boolean {
  return !!b.dndbeyondUrl && !b.sheetPublic;
}

export type KeyAction = 'closeHelp' | 'closeDrawer' | 'closeDetail' | 'focusSearch' | 'toggleHelp' | 'randomBuild';

export interface KeyInput {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  /** The event target is an input, textarea, select or contenteditable element. */
  typing: boolean;
  helpOpen: boolean;
  drawerOpen: boolean;
  detailOpen: boolean;
}

/** Decide what a keydown does. Esc closes the topmost layer; "/", "?" and "r" never fire while typing. */
export function keyAction(i: KeyInput): KeyAction | null {
  if (i.ctrlKey || i.metaKey || i.altKey) return null;
  if (i.key === 'Escape') {
    if (i.helpOpen) return 'closeHelp';
    if (i.drawerOpen) return 'closeDrawer';
    if (i.detailOpen) return 'closeDetail';
    return null;
  }
  if (i.typing) return null;
  if (i.helpOpen) return i.key === '?' ? 'toggleHelp' : null; // nothing else fires behind the help modal (R2 N4)
  if (i.key === '/') return 'focusSearch';
  if (i.key === '?') return 'toggleHelp';
  if (i.key === 'r') return 'randomBuild';
  return null;
}

export function isTypingTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable === true;
}

/**
 * Focus trap for Tab. Returns the index to focus, or null to let the browser move focus.
 * `current` is the index of the focused element in the focusable list, or -1 when outside it.
 */
export function trapIndex(current: number, count: number, shift: boolean): number | null {
  if (count === 0) return null;
  if (current === -1) return shift ? count - 1 : 0;
  if (!shift && current === count - 1) return 0;
  if (shift && current === 0) return count - 1;
  return null;
}

export const HELP_KEYS: ReadonlyArray<{ keys: string; does: string }> = [
  { keys: '/', does: 'Focus the search box' },
  { keys: 'Esc', does: 'Close the help, filters or build details' },
  { keys: 'r', does: 'Open a random build from the current results' },
  { keys: '?', does: 'Show or hide this help' },
  { keys: 'Tab', does: 'Move between cards and controls' },
  { keys: 'Enter', does: 'Open the focused build' },
];
