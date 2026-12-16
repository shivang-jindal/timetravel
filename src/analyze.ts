import type {
  Analysis,
  AuthorStat,
  Chapter,
  Commit,
  CommitSummary,
  Hotspot,
  MonthVelocity,
  RawCommit,
  RepoInfo,
  Stats,
} from "./types.ts";

const DAY = 86_400_000;
const BIGGEST_LIMIT = 10;
const HOTSPOT_LIMIT = 25;
const MAX_MONTHS = 2_400;
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export interface AnalyzeOptions {
  repo: RepoInfo;
  tags?: Map<string, string[]>;
  /** A quiet period of at least this many days starts a new chapter. */
  gapDays?: number;
  now?: Date;
  generatedAt?: string;
}

function timestampOf(date: string): number {
  const parsed = Date.parse(date);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toCommit(raw: RawCommit): Commit {
  let insertions = 0;
  let deletions = 0;
  for (const file of raw.files) {
    insertions += file.insertions;
    deletions += file.deletions;
  }
  return {
    ...raw,
    timestamp: timestampOf(raw.date),
    shortHash: raw.hash.slice(0, 7),
    insertions,
    deletions,
    churn: insertions + deletions,
    filesChanged: raw.files.length,
  };
}

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function dayKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function monthKeysBetween(first: Date, last: Date): string[] {
  const keys: string[] = [];
  let year = first.getUTCFullYear();
  let month = first.getUTCMonth();
  const lastYear = last.getUTCFullYear();
  const lastMonth = last.getUTCMonth();
  while ((year < lastYear || (year === lastYear && month <= lastMonth)) && keys.length < MAX_MONTHS) {
    keys.push(`${year}-${String(month + 1).padStart(2, "0")}`);
    month += 1;
    if (month === 12) {
      month = 0;
      year += 1;
    }
  }
  return keys;
}

function monthTitle(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Undated";
  return `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function authorKey(commit: RawCommit): string {
  const email = commit.email.trim().toLowerCase();
  return email || `name:${commit.author.trim().toLowerCase()}`;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/**
 * Cluster a chronological run of commits into chapters.
 *
 * A chapter ends after a release tag, or after a quiet period of `gapDays`.
 * Tagged chapters take the tag's name; untagged ones are named after the month
 * they begin in. Everything is derived from the commits themselves, so the
 * function is deterministic and easy to test.
 */
export function clusterChapters(commits: Commit[], tags: Map<string, string[]> = new Map(), gapDays = 30): Chapter[] {
  const ordered = [...commits].sort((a, b) => a.timestamp - b.timestamp || a.hash.localeCompare(b.hash));
  const groups: Commit[][] = [];
  let current: Commit[] = [];
  let previous: Commit | null = null;

  for (const commit of ordered) {
    if (previous && current.length > 0) {
      const gap = (commit.timestamp - previous.timestamp) / DAY;
      const previousTags = tags.get(previous.hash) ?? [];
      if (gap >= gapDays || previousTags.length > 0) {
        groups.push(current);
        current = [];
      }
    }
    current.push(commit);
    previous = commit;
  }
  if (current.length > 0) groups.push(current);

  const usedTitles = new Map<string, number>();
  return groups.map((group, index) => {
    const chapterTags = group.flatMap((commit) => tags.get(commit.hash) ?? []);
    const tag = chapterTags.length > 0 ? chapterTags[chapterTags.length - 1] : null;
    const baseTitle = tag ?? monthTitle(group[0].date);
    const seen = (usedTitles.get(baseTitle) ?? 0) + 1;
    usedTitles.set(baseTitle, seen);
    const title = seen === 1 ? baseTitle : `${baseTitle} · part ${seen}`;
    const voices = new Set(group.map((commit) => authorKey(commit))).size;
    return {
      id: `chapter-${index + 1}`,
      index: index + 1,
      title,
      subtitle: `${plural(group.length, "commit")} · ${plural(voices, "voice")}`,
      tag,
      start: group[0].date,
      end: group[group.length - 1].date,
      commits: group,
    };
  });
}

function buildStats(commits: Commit[], velocity: MonthVelocity[], cast: AuthorStat[], fileCount: number, releaseCount: number, now: Date): Stats {
  const first = commits[0] ?? null;
  const last = commits[commits.length - 1] ?? null;
  const insertions = commits.reduce((sum, commit) => sum + commit.insertions, 0);
  const deletions = commits.reduce((sum, commit) => sum + commit.deletions, 0);
  const activeDays = new Set(commits.map((commit) => dayKey(new Date(commit.timestamp)))).size;
  const spanDays = first && last ? Math.max(0, Math.round((last.timestamp - first.timestamp) / DAY)) : 0;
  const ageDays = first ? Math.max(0, Math.floor((now.getTime() - first.timestamp) / DAY)) : 0;
  const months = Math.max(1, velocity.length);

  return {
    commits: commits.length,
    authors: cast.length,
    files: fileCount,
    insertions,
    deletions,
    churn: insertions + deletions,
    firstCommit: first ? first.date : null,
    lastCommit: last ? last.date : null,
    spanDays,
    ageDays,
    activeDays,
    commitsPerMonth: commits.length / months,
    releases: releaseCount,
  };
}

/** Turn raw git history into everything the documentary and --json need. */
export function analyze(rawCommits: RawCommit[], options: AnalyzeOptions): Analysis {
  const tags = options.tags ?? new Map<string, string[]>();
  const gapDays = options.gapDays ?? 30;
  const now = options.now ?? new Date();
  const generatedAt = options.generatedAt ?? now.toISOString();
  const commits = rawCommits
    .map(toCommit)
    .sort((a, b) => a.timestamp - b.timestamp || a.hash.localeCompare(b.hash));

  const authorMap = new Map<string, {
    name: string;
    nameCounts: Map<string, number>;
    email: string;
    commits: number;
    insertions: number;
    deletions: number;
    first: number;
    last: number;
  }>();
  const fileMap = new Map<string, { touches: number; insertions: number; deletions: number; authors: Set<string> }>();
  const monthMap = new Map<string, MonthVelocity>();

  for (const commit of commits) {
    const key = authorKey(commit);
    let author = authorMap.get(key);
    if (!author) {
      author = {
        name: commit.author,
        nameCounts: new Map(),
        email: commit.email.trim(),
        commits: 0,
        insertions: 0,
        deletions: 0,
        first: commit.timestamp,
        last: commit.timestamp,
      };
      authorMap.set(key, author);
    }
    author.commits += 1;
    author.insertions += commit.insertions;
    author.deletions += commit.deletions;
    author.first = Math.min(author.first, commit.timestamp);
    author.last = Math.max(author.last, commit.timestamp);
    author.nameCounts.set(commit.author, (author.nameCounts.get(commit.author) ?? 0) + 1);

    for (const file of commit.files) {
      let hotspot = fileMap.get(file.path);
      if (!hotspot) {
        hotspot = { touches: 0, insertions: 0, deletions: 0, authors: new Set() };
        fileMap.set(file.path, hotspot);
      }
      hotspot.touches += 1;
      hotspot.insertions += file.insertions;
      hotspot.deletions += file.deletions;
      hotspot.authors.add(key);
    }

    const date = new Date(commit.timestamp);
    const month = monthKey(date);
    let bucket = monthMap.get(month);
    if (!bucket) {
      bucket = { month, commits: 0, insertions: 0, deletions: 0 };
      monthMap.set(month, bucket);
    }
    bucket.commits += 1;
    bucket.insertions += commit.insertions;
    bucket.deletions += commit.deletions;
  }

  const totalLines = commits.reduce((sum, commit) => sum + commit.churn, 0);
  const cast: AuthorStat[] = [...authorMap.values()]
    .map((author) => {
      let name = author.name;
      let best = 0;
      for (const [candidate, count] of author.nameCounts) {
        if (count > best) {
          best = count;
          name = candidate;
        }
      }
      const churn = author.insertions + author.deletions;
      return {
        name,
        email: author.email,
        commits: author.commits,
        insertions: author.insertions,
        deletions: author.deletions,
        churn,
        commitShare: commits.length > 0 ? author.commits / commits.length : 0,
        lineShare: totalLines > 0 ? churn / totalLines : 0,
        first: new Date(author.first).toISOString(),
        last: new Date(author.last).toISOString(),
      };
    })
    .sort((a, b) => b.commits - a.commits || b.churn - a.churn || a.name.localeCompare(b.name));

  const hotspots: Hotspot[] = [...fileMap.entries()]
    .map(([path, file]) => ({
      path,
      touches: file.touches,
      insertions: file.insertions,
      deletions: file.deletions,
      churn: file.insertions + file.deletions,
      authors: file.authors.size,
    }))
    .sort((a, b) => b.touches - a.touches || b.churn - a.churn || a.path.localeCompare(b.path))
    .slice(0, HOTSPOT_LIMIT);

  let velocity: MonthVelocity[] = [];
  if (commits.length > 0) {
    const first = new Date(commits[0].timestamp);
    const last = new Date(commits[commits.length - 1].timestamp);
    velocity = monthKeysBetween(first, last).map((month) => monthMap.get(month) ?? { month, commits: 0, insertions: 0, deletions: 0 });
  }

  const biggest: CommitSummary[] = [...commits]
    .sort((a, b) => b.churn - a.churn || b.filesChanged - a.filesChanged || a.hash.localeCompare(b.hash))
    .slice(0, BIGGEST_LIMIT)
    .map((commit) => ({
      hash: commit.hash,
      shortHash: commit.shortHash,
      subject: commit.subject,
      author: commit.author,
      date: commit.date,
      insertions: commit.insertions,
      deletions: commit.deletions,
      churn: commit.churn,
      filesChanged: commit.filesChanged,
    }));

  const releases = [...new Set([...tags.values()].flat())];
  const chapters = clusterChapters(commits, tags, gapDays);
  const stats = buildStats(commits, velocity, cast, fileMap.size, releases.length, now);

  return {
    schema: "timetravel/v1",
    generatedAt,
    repo: options.repo,
    stats,
    chapters,
    cast,
    hotspots,
    velocity,
    biggest,
    releases,
  };
}

export { DAY, MONTH_NAMES };
