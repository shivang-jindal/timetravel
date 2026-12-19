/** A single file touched by a commit, as reported by `git log --numstat`. */
export interface FileChange {
  path: string;
  insertions: number;
  deletions: number;
  /** Binary files have no line counts; git prints `-` for both columns. */
  binary: boolean;
}

/** A commit exactly as it comes out of git, before analysis. */
export interface RawCommit {
  hash: string;
  author: string;
  email: string;
  /** Author date, strict ISO 8601 (git's `%aI`). */
  date: string;
  subject: string;
  parents: string[];
  files: FileChange[];
}

export interface RepoInfo {
  name: string;
  path: string;
  branch: string;
  head: string | null;
  remote: string | null;
}

/** A commit enriched with totals that the rest of the pipeline uses. */
export interface Commit extends RawCommit {
  timestamp: number;
  shortHash: string;
  insertions: number;
  deletions: number;
  churn: number;
  filesChanged: number;
}

export const THEMES = ["dark", "light", "auto"] as const;

/** Colour scheme of the generated page. `auto` follows the reader's system. */
export type Theme = (typeof THEMES)[number];

export function isTheme(value: unknown): value is Theme {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

export interface Chapter {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  tag: string | null;
  start: string;
  end: string;
  commits: Commit[];
}

export interface AuthorStat {
  name: string;
  email: string;
  commits: number;
  insertions: number;
  deletions: number;
  churn: number;
  /** Share of all commits, 0..1. */
  commitShare: number;
  /** Share of all changed lines, 0..1. */
  lineShare: number;
  first: string;
  last: string;
}

export interface Hotspot {
  path: string;
  /** Number of commits that touched this file. */
  touches: number;
  insertions: number;
  deletions: number;
  churn: number;
  authors: number;
}

export interface MonthVelocity {
  /** Calendar month in UTC, `YYYY-MM`. */
  month: string;
  commits: number;
  insertions: number;
  deletions: number;
}

export interface CommitSummary {
  hash: string;
  shortHash: string;
  subject: string;
  author: string;
  date: string;
  insertions: number;
  deletions: number;
  churn: number;
  filesChanged: number;
}

export interface Stats {
  commits: number;
  authors: number;
  files: number;
  insertions: number;
  deletions: number;
  churn: number;
  firstCommit: string | null;
  lastCommit: string | null;
  /** Days between the first and last commit. */
  spanDays: number;
  /** Days between the first commit and the moment of analysis. */
  ageDays: number;
  /** Distinct UTC days with at least one commit. */
  activeDays: number;
  commitsPerMonth: number;
  releases: number;
}

export interface Analysis {
  schema: "timetravel/v1";
  generatedAt: string;
  repo: RepoInfo;
  stats: Stats;
  chapters: Chapter[];
  cast: AuthorStat[];
  hotspots: Hotspot[];
  velocity: MonthVelocity[];
  biggest: CommitSummary[];
  releases: string[];
}
