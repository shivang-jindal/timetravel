export { analyze, clusterChapters } from "./analyze.ts";
export { escapeHtml, escapeJsonForScript, formatCompact, formatNumber } from "./html.ts";
export { isGitRepo, parseGitLog, parseTags, readCommits, readRepoInfo, readTags } from "./git.ts";
export { formatDate, formatRange, initials, renderDocumentary, truncate } from "./render.ts";
export { renderMarkdown } from "./markdown.ts";
export { serveHtml } from "./serve.ts";
export type {
  Analysis,
  AuthorStat,
  Chapter,
  Commit,
  CommitSummary,
  FileChange,
  Hotspot,
  MonthVelocity,
  RawCommit,
  RepoInfo,
  Stats,
  Theme,
} from "./types.ts";
