import type {
  Analysis,
  AuthorStat,
  Chapter,
  Commit,
  CommitSummary,
  Hotspot,
  MonthVelocity,
  Theme,
} from "./types.ts";
import { escapeHtml, escapeJsonForScript, formatCompact, formatNumber } from "./html.ts";
import { STYLES, themeOverrides } from "./styles.ts";
import { CLIENT_SCRIPT } from "./script.ts";

export const PITCH = "Your git history, as an interactive documentary.";
export const TAGLINE = "One command. One self-contained HTML file.";const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PALETTE = [
  "#8aa4ff", "#45e0b0", "#ffbf7a", "#ff7d95", "#c792ea", "#7fdbca",
  "#f78c6c", "#82aaff", "#c3e88d", "#ffcb6b", "#f07178", "#89ddff",
  "#b2f2bb", "#e599f7", "#ffa8a8", "#74c0fc",
];

const esc = escapeHtml;

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

export function formatRange(start: string, end: string): string {
  const first = formatDate(start);
  const last = formatDate(end);
  return first === last ? first : `${first} → ${last}`;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] ?? "" : "";
  return (first + last).toUpperCase() || "?";
}

export function truncate(text: string, max: number): string {
  const characters = Array.from(text);
  if (characters.length <= max) return text;
  return `${characters.slice(0, Math.max(1, max - 1)).join("")}…`;
}

function percent(share: number): string {
  if (!Number.isFinite(share) || share <= 0) return "0%";
  if (share < 0.01) return "<1%";
  return `${Math.round(share * 100)}%`;
}

function colorFor(index: number): string {
  return PALETTE[((index % PALETTE.length) + PALETTE.length) % PALETTE.length];
}

function barWidth(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  return Math.max(0, Math.min(100, (value / max) * 100));
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function shortMonth(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  if (!year || !monthNumber) return month;
  return `${MONTHS_SHORT[monthNumber - 1] ?? "?"} '${String(year).slice(2)}`;
}

function numberItem(label: string, value: string): string {
  return `<div class="number"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
}

function authorColorMap(analysis: Analysis): Map<string, string> {
  const colors = new Map<string, string>();
  analysis.cast.forEach((person, index) => {
    const color = colorFor(index);
    if (person.email) colors.set(person.email.trim().toLowerCase(), color);
    colors.set(person.name.trim().toLowerCase(), color);
  });
  return colors;
}

function commitColor(commit: Commit, colors: Map<string, string>): string {
  return colors.get(commit.email.trim().toLowerCase())
    ?? colors.get(commit.author.trim().toLowerCase())
    ?? colorFor(0);
}

function renderHero(analysis: Analysis): string {
  const { repo, stats, chapters } = analysis;
  const range = stats.firstCommit && stats.lastCommit ? formatRange(stats.firstCommit, stats.lastCommit) : "No commits yet";
  const firstChapter = chapters[0];
  const beginHref = firstChapter ? `#${esc(firstChapter.id)}` : "#evidence";
  return `<header class="hero" id="top">
  <div class="shell">
    <p class="kicker"><span class="dot" aria-hidden="true"></span> A git documentary · ${plural(chapters.length, "chapter")}</p>
    <h1>${esc(repo.name)}</h1>
    <p class="lede">${esc(PITCH)} <span class="muted">${esc(TAGLINE)}</span></p>
    <p class="repo-meta"><code>${esc(repo.path)}</code> · ${esc(repo.branch)} · ${esc(range)}</p>
    <dl class="numbers">
      ${numberItem("Commits", formatNumber(stats.commits))}
      ${numberItem("Contributors", formatNumber(stats.authors))}
      ${numberItem("Files touched", formatNumber(stats.files))}
      ${numberItem("Lines changed", formatNumber(stats.churn))}
      ${numberItem("Pace", `${stats.commitsPerMonth.toFixed(1)}/mo`)}
    </dl>
    <div class="hero-actions">
      <a class="button" href="${beginHref}">${firstChapter ? "Begin the story" : "Jump to the numbers"}</a>
      <button class="button ghost" type="button" data-help>Keyboard shortcuts <kbd>?</kbd></button>
    </div>
    <p class="scroll-cue">Scroll to travel</p>
  </div>
</header>`;
}

function renderRail(chapters: Chapter[]): string {
  if (chapters.length === 0) return "";
  return `<nav class="rail" aria-label="Chapters">
${chapters.map((chapter) => `  <a class="rail-link" href="#${esc(chapter.id)}" data-rail="${esc(chapter.id)}" aria-label="Chapter ${chapter.index}: ${esc(chapter.title)}"><em>${esc(truncate(chapter.title, 28))}</em><span aria-hidden="true"></span></a>`).join("\n")}
</nav>`;
}

function renderCommit(commit: Commit, color: string, maxChurn: number): string {
  const merge = commit.parents.length > 1 ? `<span class="merge-pill">merge</span>` : "";
  const churn = commit.churn > 0
    ? `<span class="churn" aria-hidden="true"><i style="width:${barWidth(commit.churn, maxChurn).toFixed(1)}%"></i></span>`
    : "";
  return `<article class="commit" data-reveal data-hash="${esc(commit.hash)}">
  <div class="commit-spine" aria-hidden="true"><span class="commit-dot" style="--dot:${color}"></span></div>
  <div class="commit-body">
    <header class="commit-top">
      <code class="hash">${esc(commit.shortHash)}</code>
      <time datetime="${esc(commit.date)}">${esc(formatDate(commit.date))}</time>
      <span class="commit-author"><span class="avatar" style="--avatar:${color}" aria-hidden="true">${esc(initials(commit.author))}</span>${esc(commit.author)}</span>
      ${merge}
    </header>
    <h3>${esc(commit.subject)}</h3>
    <footer class="commit-foot">
      <span>${plural(commit.filesChanged, "file")}</span>
      <span class="add">+${formatNumber(commit.insertions)}</span>
      <span class="del">−${formatNumber(commit.deletions)}</span>
      ${churn}
    </footer>
  </div>
</article>`;
}

function renderChapter(chapter: Chapter, colors: Map<string, string>, maxChurn: number): string {
  const tag = chapter.tag ? ` · release ${esc(chapter.tag)}` : "";
  return `<section class="chapter" id="${esc(chapter.id)}" data-chapter="${chapter.index}" aria-labelledby="${esc(chapter.id)}-title">
  <div class="shell">
    <header class="chapter-head" data-reveal>
      <span class="chapter-num" aria-hidden="true">${String(chapter.index).padStart(2, "0")}</span>
      <p class="chapter-kicker">Chapter ${String(chapter.index).padStart(2, "0")}${tag}</p>
      <h2 id="${esc(chapter.id)}-title">${esc(chapter.title)}</h2>
      <p class="chapter-meta">${esc(formatRange(chapter.start, chapter.end))} · ${esc(chapter.subtitle)}</p>
    </header>
    <div class="commits">
      ${chapter.commits.map((commit) => renderCommit(commit, commitColor(commit, colors), maxChurn)).join("\n")}
    </div>
  </div>
</section>`;
}

function renderChurnChart(velocity: MonthVelocity[]): string {
  if (velocity.length === 0) {
    return `<figure class="panel chart"><div class="empty"><strong>No churn to chart</strong>No commits matched this range.</div></figure>`;
  }

  const width = 1000;
  const height = 300;
  const pad = { left: 48, right: 16, top: 24, bottom: 44 };
  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;
  const baseline = pad.top + innerHeight;
  const maxChurn = velocity.reduce((max, month) => Math.max(max, month.insertions + month.deletions), 1);
  const maxCommits = velocity.reduce((max, month) => Math.max(max, month.commits), 1);
  const step = innerWidth / velocity.length;
  const barWidth = Math.max(1, Math.min(16, step * 0.28));
  const labelEvery = Math.max(1, Math.ceil(velocity.length / 10));

  const grid = [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
    const y = baseline - innerHeight * fraction;
    return `<line class="grid-line" x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}"></line><text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${esc(formatCompact(maxChurn * fraction))}</text>`;
  }).join("\n");

  const bars = velocity.map((month, index) => {
    const center = pad.left + step * index + step / 2;
    const insertionHeight = (month.insertions / maxChurn) * innerHeight;
    const deletionHeight = (month.deletions / maxChurn) * innerHeight;
    const commitY = baseline - (month.commits / maxCommits) * innerHeight;
    const label = index % labelEvery === 0 || index === velocity.length - 1
      ? `<text x="${center.toFixed(1)}" y="${height - 16}" text-anchor="middle">${esc(shortMonth(month.month))}</text>`
      : "";
    return `<g><title>${esc(month.month)}: ${plural(month.commits, "commit")}, +${formatNumber(month.insertions)} −${formatNumber(month.deletions)}</title><rect class="bar-ins" x="${(center - barWidth - 1).toFixed(1)}" y="${(baseline - insertionHeight).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${Math.max(0, insertionHeight).toFixed(1)}" rx="1"></rect><rect class="bar-del" x="${(center + 1).toFixed(1)}" y="${(baseline - deletionHeight).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${Math.max(0, deletionHeight).toFixed(1)}" rx="1"></rect><circle class="commit-dot" cx="${center.toFixed(1)}" cy="${commitY.toFixed(1)}" r="1.6"></circle>${label}</g>`;
  }).join("\n");

  const points = velocity.map((month, index) => {
    const center = pad.left + step * index + step / 2;
    const commitY = baseline - (month.commits / maxCommits) * innerHeight;
    return `${center.toFixed(1)},${commitY.toFixed(1)}`;
  }).join(" ");

  const totalInsertions = velocity.reduce((sum, month) => sum + month.insertions, 0);
  const totalDeletions = velocity.reduce((sum, month) => sum + month.deletions, 0);

  return `<figure class="panel chart">
  <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="churn-title churn-desc">
    <title id="churn-title">Churn and commit velocity per month</title>
    <desc id="churn-desc">${esc(`Across ${velocity.length} months: ${formatNumber(totalInsertions)} insertions and ${formatNumber(totalDeletions)} deletions.`)}</desc>
    ${grid}
    ${bars}
    <polyline class="commit-line" points="${points}" vector-effect="non-scaling-stroke"></polyline>
  </svg>
  <div class="legend">
    <span><i class="swatch" style="--swatch:var(--green)"></i>insertions</span>
    <span><i class="swatch" style="--swatch:var(--red)"></i>deletions</span>
    <span><i class="swatch" style="--swatch:var(--warm)"></i>commits</span>
  </div>
</figure>`;
}

function renderConstellation(analysis: Analysis): string {
  const { cast, repo, stats } = analysis;
  if (cast.length === 0) {
    return `<figure class="panel constellation"><div class="empty"><strong>The sky is empty</strong>No contributors in this range.</div></figure>`;
  }

  const width = 900;
  const height = 520;
  const cx = width / 2;
  const cy = height / 2 - 10;
  const rx = 260;
  const ry = 165;
  const top = cast.slice(0, 14);
  const rest = cast.slice(14);
  const totalCommits = Math.max(1, stats.commits);
  const nodes = top.map((person, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(1, top.length + (rest.length > 0 ? 1 : 0));
    const share = person.commits / totalCommits;
    return { key: person.email || person.name, label: person.name, commits: person.commits, share, color: colorFor(index), angle };
  });
  if (rest.length > 0) {
    const commits = rest.reduce((sum, person) => sum + person.commits, 0);
    const angle = -Math.PI / 2 + (top.length * Math.PI * 2) / (top.length + 1);
    nodes.push({ key: "others", label: `others (${rest.length})`, commits, share: commits / totalCommits, color: "#8b93a8", angle });
  }

  const orbits = [0.4, 0.7, 1].map((scale) => `<ellipse class="orbit" cx="${cx}" cy="${cy}" rx="${(rx * scale).toFixed(1)}" ry="${(ry * scale).toFixed(1)}"></ellipse>`).join("\n    ");
  const edges = nodes.map((node) => {
    const x = cx + Math.cos(node.angle) * rx;
    const y = cy + Math.sin(node.angle) * ry;
    return `<line class="edge" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke-width="${(1 + node.share * 4).toFixed(2)}" stroke-opacity="${(0.14 + node.share * 0.5).toFixed(2)}"></line>`;
  }).join("\n    ");
  const stars = nodes.map((node) => {
    const x = cx + Math.cos(node.angle) * rx;
    const y = cy + Math.sin(node.angle) * ry;
    const radius = 5 + Math.sqrt(node.share) * 32;
    const labelX = x + Math.cos(node.angle) * (radius + 9);
    const labelY = y + Math.sin(node.angle) * (radius + 9);
    const anchor = Math.cos(node.angle) > 0.2 ? "start" : Math.cos(node.angle) < -0.2 ? "end" : "middle";
    return `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius.toFixed(1)}" fill="${node.color}" fill-opacity="0.9"><title>${esc(node.label)}: ${plural(node.commits, "commit")} (${percent(node.share)})</title></circle><text class="star-label" x="${labelX.toFixed(1)}" y="${(labelY + 3).toFixed(1)}" text-anchor="${anchor}">${esc(truncate(node.label, 20))}</text></g>`;
  }).join("\n    ");

  return `<figure class="panel constellation">
  <svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="constellation-title">
    <title id="constellation-title">Contributor constellation</title>
    ${orbits}
    ${edges}
    ${stars}
    <circle cx="${cx}" cy="${cy}" r="11" fill="var(--accent)"></circle>
    <circle cx="${cx}" cy="${cy}" r="20" fill="none" stroke="var(--accent)" stroke-opacity="0.25"></circle>
    <text class="hub-label" x="${cx}" y="${cy + 38}" text-anchor="middle">${esc(truncate(repo.name, 22))}</text>
  </svg>
  <figcaption>Each star is a contributor; size and orbit weight follow their share of ${formatNumber(stats.commits)} commits.${rest.length > 0 ? ` The ${rest.length} smallest contributors are folded into one star.` : ""}</figcaption>
</figure>`;
}

function renderHotspots(hotspots: Hotspot[]): string {
  if (hotspots.length === 0) {
    return `<div class="panel"><div class="empty"><strong>No hotspots</strong>No files were touched in this range.</div></div>`;
  }
  const maxTouches = Math.max(1, ...hotspots.map((hotspot) => hotspot.touches));
  const shown = hotspots.slice(0, 12);
  return `<div class="panel">
  <h3>Hotspots</h3>
  <p>Files that kept pulling the story back.</p>
  <ol class="hotspots">
${shown.map((hotspot) => `    <li class="hotspot">
      <div class="hotspot-top"><code class="hotspot-path">${esc(hotspot.path)}</code><span class="hotspot-count">${plural(hotspot.touches, "touch")}</span></div>
      <div class="bar" aria-hidden="true"><i style="width:${barWidth(hotspot.touches, maxTouches).toFixed(1)}%"></i></div>
      <div class="hotspot-meta">+${formatNumber(hotspot.insertions)} −${formatNumber(hotspot.deletions)} · ${plural(hotspot.authors, "author")}</div>
    </li>`).join("\n")}
  </ol>
  ${hotspots.length > shown.length ? `<p class="more">and ${hotspots.length - shown.length} more in the JSON export</p>` : ""}
</div>`;
}

function renderCast(cast: AuthorStat[]): string {
  if (cast.length === 0) {
    return `<div class="panel"><div class="empty"><strong>No cast</strong>No contributors in this range.</div></div>`;
  }
  const shown = cast.slice(0, 18);
  return `<div class="cast-grid">
${shown.map((person, index) => `  <article class="person panel" data-reveal>
    <div class="person-head">
      <span class="avatar avatar-lg" style="--avatar:${colorFor(index)}" aria-hidden="true">${esc(initials(person.name))}</span>
      <div><h3>${esc(person.name)}</h3><p>${esc(person.email || "no email")}</p></div>
    </div>
    <dl class="person-stats">
      <div><dt>Commits</dt><dd>${formatNumber(person.commits)} <small>${percent(person.commitShare)}</small></dd></div>
      <div><dt>Lines</dt><dd><span class="add">+${formatNumber(person.insertions)}</span> <span class="del">−${formatNumber(person.deletions)}</span> <small>${percent(person.lineShare)}</small></dd></div>
    </dl>
    <div class="meter" aria-hidden="true"><i style="width:${barWidth(person.commitShare, 1).toFixed(1)}%"></i></div>
  </article>`).join("\n")}
</div>
${cast.length > shown.length ? `<p class="more">and ${cast.length - shown.length} more contributors in the JSON export</p>` : ""}`;
}

function renderBiggest(biggest: CommitSummary[]): string {
  if (biggest.length === 0) {
    return `<div class="panel"><div class="empty"><strong>Nothing to rank</strong>No commits in this range.</div></div>`;
  }
  return `<div class="panel">
  <h3>Biggest commits</h3>
  <p>Ranked by lines changed, merges included.</p>
  <ol class="biggest">
${biggest.slice(0, 8).map((commit, index) => `    <li>
      <span class="biggest-index">${String(index + 1).padStart(2, "0")}</span>
      <div><h3>${esc(commit.subject)}</h3><small>${esc(commit.shortHash)} · ${esc(commit.author)} · ${esc(formatDate(commit.date))} · ${plural(commit.filesChanged, "file")}</small></div>
      <span class="biggest-churn"><span class="add">+${formatNumber(commit.insertions)}</span> <span class="del">−${formatNumber(commit.deletions)}</span></span>
    </li>`).join("\n")}
  </ol>
</div>`;
}

function renderEvidence(analysis: Analysis): string {
  return `<section class="interlude" id="evidence">
  <div class="shell">
    <div class="section-head" data-reveal>
      <p class="eyebrow">The evidence</p>
      <h2>The shape of the work</h2>
      <p>${esc(formatNumber(analysis.stats.churn))} changed lines across ${plural(analysis.velocity.length, "month")} and ${plural(analysis.stats.authors, "contributor")}. Hover the bars for the raw numbers.</p>
    </div>
    <div class="grid-2">
      ${renderChurnChart(analysis.velocity)}
      ${renderConstellation(analysis)}
    </div>
  </div>
</section>

<section class="interlude" id="hotspots">
  <div class="shell">
    <div class="section-head" data-reveal>
      <p class="eyebrow">Recurring characters</p>
      <h2>Where the story kept returning</h2>
      <p>The files with the most appearances, and the commits that moved the most lines.</p>
    </div>
    <div class="grid-2">
      ${renderHotspots(analysis.hotspots)}
      ${renderBiggest(analysis.biggest)}
    </div>
  </div>
</section>

<section class="cast" id="cast">
  <div class="shell">
    <div class="section-head" data-reveal>
      <p class="eyebrow">The cast</p>
      <h2>Everyone who left a mark</h2>
      <p>Share of commits, and share of changed lines.</p>
    </div>
    ${renderCast(analysis.cast)}
  </div>
</section>`;
}

function renderShortcuts(): string {
  return `<dialog class="shortcuts" id="shortcuts" aria-labelledby="shortcuts-title">
  <h2 id="shortcuts-title">Travel faster</h2>
  <dl>
    <dt><kbd>j</kbd> / <kbd>↓</kbd></dt><dd>Next chapter</dd>
    <dt><kbd>k</kbd> / <kbd>↑</kbd></dt><dd>Previous chapter</dd>
    <dt><kbd>Home</kbd></dt><dd>Back to the beginning</dd>
    <dt><kbd>End</kbd></dt><dd>Jump to the last chapter</dd>
    <dt><kbd>?</kbd></dt><dd>Open this panel</dd>
    <dt><kbd>Esc</kbd></dt><dd>Close this panel</dd>
  </dl>
  <form method="dialog"><button class="button ghost" type="submit">Close</button></form>
</dialog>`;
}

function embeddedData(analysis: Analysis): unknown {
  return {
    schema: analysis.schema,
    generatedAt: analysis.generatedAt,
    repo: analysis.repo,
    stats: analysis.stats,
    chapters: analysis.chapters.map((chapter) => ({
      id: chapter.id,
      index: chapter.index,
      title: chapter.title,
      tag: chapter.tag,
      start: chapter.start,
      end: chapter.end,
      commits: chapter.commits.length,
    })),
    cast: analysis.cast.map((person) => ({
      name: person.name,
      email: person.email,
      commits: person.commits,
      commitShare: person.commitShare,
      lineShare: person.lineShare,
    })),
    hotspots: analysis.hotspots.slice(0, 10),
    velocity: analysis.velocity,
    biggest: analysis.biggest.map((commit) => ({
      hash: commit.hash,
      shortHash: commit.shortHash,
      subject: commit.subject,
      churn: commit.churn,
    })),
  };
}

export interface RenderOptions {
  /** Colour scheme of the page. Defaults to dark. */
  theme?: Theme;
}

/** Render the whole self-contained documentary as one HTML string. */
export function renderDocumentary(analysis: Analysis, options: RenderOptions = {}): string {
  const theme = options.theme ?? "dark";
  const colors = authorColorMap(analysis);
  const maxChurn = analysis.chapters.reduce(
    (chapterMax, chapter) => chapter.commits.reduce((commitMax, commit) => Math.max(commitMax, commit.churn), chapterMax),
    1,
  );
  const chapters = analysis.chapters.map((chapter) => renderChapter(chapter, colors, maxChurn)).join("\n");
  const { repo, stats } = analysis;
  const range = stats.firstCommit && stats.lastCommit ? formatRange(stats.firstCommit, stats.lastCommit) : "No commits yet";

  return `<!doctype html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="${theme === "light" ? "light" : theme === "auto" ? "dark light" : "dark"}">
<meta name="description" content="${esc(`${repo.name}: ${PITCH}`)}">
<meta name="generator" content="timetravel">
<title>${esc(repo.name)} · a git documentary</title>
<style>${STYLES}${themeOverrides(theme)}</style>
</head>
<body>
<a class="skip-link" href="#story">Skip to the story</a>
<div class="progress" data-progress aria-hidden="true"></div>
${renderRail(analysis.chapters)}
${renderHero(analysis)}
<main id="story">
${chapters}
${renderEvidence(analysis)}
<section class="outro">
  <div class="shell">
    <p class="wordmark">timetravel</p>
    <p>${esc(range)} · ${plural(stats.commits, "commit")} · ${plural(stats.authors, "contributor")} · ${plural(analysis.chapters.length, "chapter")}</p>
    <p>Generated ${esc(formatDate(analysis.generatedAt))} · <a href="#top">back to the beginning</a></p>
  </div>
</section>
</main>
<noscript><p class="noscript">The documentary reads fine without JavaScript; the keyboard travel and scroll reveals are enhancements.</p></noscript>
<script type="application/json" id="timetravel-data">${escapeJsonForScript(embeddedData(analysis))}</script>
<script>${CLIENT_SCRIPT}</script>
${renderShortcuts()}
</body>
</html>
`;
}
