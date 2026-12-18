// Hand-written mirror of shared/builds.schema.json and shared/taxonomy.json.
// A vitest (written by the app-scaffold item) asserts these arrays equal taxonomy.json,
// so drift between this file and the taxonomy fails a test. Array order = display order.

export const ROLES = ['Striker', 'Frontline Tank', 'Control', 'Support', 'Summoner'] as const;
export const RANGES = ['Melee', 'Mid-Range', 'Ranged', 'Skirmisher'] as const;
export const STRUCTURES = ['Mono-Class', 'Multiclass'] as const;
export const PRIMARY_STATS = ['INT', 'CHA', 'WIS', 'DEX', 'STR'] as const;
export const TIERS = ['Tier 1', 'Tier 2', 'Tier 3', 'Tier 4'] as const;
export const CASTINGS = ['None', 'Pact', 'Third', 'Half', 'Full'] as const;
export const EDITIONS = ['5.5e (2024)'] as const;

export type Role = (typeof ROLES)[number];
export type Range = (typeof RANGES)[number];
export type Structure = (typeof STRUCTURES)[number];
export type Stat = (typeof PRIMARY_STATS)[number];
export type Tier = (typeof TIERS)[number];
export type Casting = (typeof CASTINGS)[number];
export type Edition = (typeof EDITIONS)[number];

/** Integer 1-20, or exactly "X" (case sensitive) for a flexible level. */
export type ClassLevel = number | 'X';

export interface ClassSplit {
  class: string;
  subclass?: string;
  level: ClassLevel;
}

/** Paths are relative to the site root with no public/ prefix. Resolve with import.meta.env.BASE_URL. */
export interface BuildImage {
  card: string; // art/<id>-card.webp
  full: string; // art/<id>-full.webp
}

export interface BuildPdf {
  label: string;
  file: string; // pdfs/<file>
}

export interface Build {
  id: string;
  name: string;
  characterName?: string; // optional; gold italic subtitle, the build name stays the title and sort key
  tagline: string;
  edition: Edition;
  species: string;
  background?: string; // e.g. "Scribe (Skilled)"
  classes: ClassSplit[];
  role: Role[];
  range: Range[];
  structure: Structure;
  primaryStat: Stat;
  casting: Casting;
  image?: BuildImage;
  imageAlt?: string; // optional; alt text for the portrait, default "Portrait of <characterName or name>"
  onlineLevel: number; // integer 1-20
  tier: Tier;
  dndbeyondUrl?: string; // optional; when present starts with https://www.dndbeyond.com/
  sheetPublic: boolean;
  pdfs: BuildPdf[];
  tableNotes: string[];
  pitch: string;
  signatureMoment: string;
  signatureKit: string;
  coreLoop: string;
  milestones: string;
  partySynergy: string;
  weaknesses: string;
  /** Optional. Markdown bullets grouped by rarity. Key is omitted when the section is absent. */
  recommendedMagicItems?: string;
  /** Optional. Markdown from the "## Backstory" section; key omitted when absent. Shown last, collapsed. */
  backstory?: string;
}

export interface BuildsFile {
  schema: 1;
  builds: Build[];
}
