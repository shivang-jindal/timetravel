# timetravel

> **Your git history, as an interactive documentary - one command, one self-contained HTML file.**

`timetravel` reads a repository with `git log`, turns the history into chapters, characters and statistics, and writes a single HTML page you can open anywhere. No build step, no dependencies, no CDN, no fonts to fetch. The page works offline and keeps working when the repository is long gone.

```console
$ timetravel ../my-repo --open
timetravel: wrote /home/ada/my-repo/timetravel.html (214.8 KB · 842 commits · 23 chapters)
```

[![CI](https://github.com/shivang-jindal/timetravel/actions/workflows/ci.yml/badge.svg)](https://github.com/shivang-jindal/timetravel/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-8aa4ff.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D24-45e0b0.svg)](https://nodejs.org)

## Why

Git history is already a story: long quiet stretches, sudden releases, one file everybody keeps reopening. `timetravel` treats that history as a documentary instead of a spreadsheet.

- **Chapters** come from time gaps and release tags.
- **A cast** of contributors, with their share of commits and changed lines.
- **A churn chart** and **velocity** for every month in the repo's life.
- **Hotspots**: the files that kept pulling the story back.
- **The biggest commits**, ranked by lines moved.
- **One HTML file** with inline CSS, JavaScript and data. Open it from disk, email it, archive it.

## Requirements

- Node.js **24 or newer** (TypeScript runs directly through native type stripping)
- `git` on `PATH`

Nothing else. There is no install step for the project itself and there are no runtime dependencies.

## Quickstart

```console
git clone https://github.com/shivang-jindal/timetravel.git
cd timetravel

# analyze the current repository
node src/cli.ts

# analyze another one, open the result
node src/cli.ts ../some-project --open

# machine-readable instead
node src/cli.ts ../some-project --json > history.json
```

To get a `timetravel` command on your `PATH`:

```console
npm install -g .
timetravel --help
```

`npm` only creates the launcher here; the program itself is still just Node running TypeScript.

## CLI

```
timetravel [repoPath] [--out <file>] [--since <date>] [--max <n>] [--author <pat>] [--path <path>] [--gap <days>] [--chapter <n>] [--theme <name>] [--json] [--markdown] [--serve] [--open]
```

| Option | Meaning |
| --- | --- |
| `repoPath` | Repository to read. Defaults to the current directory. Any subdirectory of a work tree works. |
| `--out <file>` | Write the HTML there. Default `timetravel.html`. With `--json`, defaults to stdout. |
| `--since <date>` | Only commits after this date. Anything git understands: `2023-01-01`, `2 weeks ago`, `last monday`. |
| `--max <n>` | Keep at most `n` commits (the newest ones). |
| `--author <pat>` | Only commits whose author matches the git regex `pat`. |
| `--path <path>` | Only commits touching `path` (a file, directory or pathspec). File statistics are limited to that path when it is a plain file or directory. |
| `--gap <days>` | Quiet period that starts a new chapter (default 30). |
| `--chapter <n>` | Render only chapter `n` (1-based) as a standalone documentary with its own numbers. |
| `--theme <name>` | `dark` (default), `light`, or `auto` to follow the reader's system. |
| `--json` | Print the full analysis as JSON instead of HTML. |
| `--markdown` | Print a Markdown summary instead of HTML (chapters, cast, hotspots, biggest commits, releases). |
| `--serve` | Serve the page on `http://127.0.0.1:4317` (override with `PORT`). |
| `--open` | Open the result in your browser. |
| `-h`, `--help` | Usage. |
| `-v`, `--version` | Version. |

`--serve` and `--json` cannot be combined. `--json --out history.json` writes the JSON to a file instead of stdout.

`--markdown` is the paste-into-an-issue form of the same analysis; with `--out` it writes a file:

```console
timetravel ../my-repo --markdown --out HISTORY.md
```

### JSON shape

The JSON export is stable and versioned by `schema: "timetravel/v1"`:

```jsonc
{
  "schema": "timetravel/v1",
  "generatedAt": "2026-12-16T09:41:07.231Z",
  "repo": { "name": "my-repo", "path": "/home/ada/my-repo", "branch": "main", "head": "…", "remote": "…" },
  "stats": {
    "commits": 842, "authors": 12, "files": 391, "insertions": 48210, "deletions": 19733,
    "churn": 67943, "firstCommit": "2019-04-02T…", "lastCommit": "2026-11-18T…",
    "spanDays": 2787, "ageDays": 2790, "activeDays": 411, "commitsPerMonth": 7.4, "releases": 31
  },
  "chapters": [
    { "id": "chapter-1", "index": 1, "title": "v0.1.0", "tag": "v0.1.0", "start": "…", "end": "…",
      "commits": [ { "hash": "…", "author": "Ada Lovelace", "files": [ { "path": "src/a.ts", "insertions": 10, "deletions": 2, "binary": false } ] } ] }
  ],
  "cast": [ { "name": "Ada Lovelace", "commits": 220, "commitShare": 0.26, "lineShare": 0.31 } ],
  "hotspots": [ { "path": "src/index.ts", "touches": 94, "insertions": 1200, "deletions": 800, "authors": 5 } ],
  "velocity": [ { "month": "2019-04", "commits": 12, "insertions": 640, "deletions": 102 } ],
  "biggest": [ { "shortHash": "a1b2c3d", "subject": "Rewrite the parser", "churn": 4210 } ],
  "releases": ["v0.1.0", "v0.2.0"]
}
```

Arrays and fields are omitted above only for brevity; real output is complete.

## The page

The generated HTML is a scroll-driven documentary, dark by default (`--theme light` or `--theme auto` switches the palette):

- A hero with the repository name, date range and headline numbers.
- Chapter intros with commit cards, churn bars and author avatars.
- A monthly churn/velocity chart, an SVG contributor constellation, a hotspot panel, the biggest commits and the full cast.
- A fixed chapter rail and a reading-progress line.
- Keyboard travel: `j`/`k` or `↓`/`↑` for chapters, `Home`/`End`, `?` for shortcuts.
- `prefers-reduced-motion` support: reveals, smooth scrolling and ambient animation all switch off.
- No external requests. No fonts, scripts, styles or images are fetched.

Everything is escaped before it reaches the page. A commit message containing `</script><script>alert(1)</script>` is rendered as text and the embedded JSON is escaped so it cannot close its script element.

## Design notes

1. **git is the only dependency, and it is a process, not a package.** History comes from one `git log --numstat` call; tags come from one `git for-each-ref` call. No git library is reimplemented.
2. **A parseable wire format.** Records are separated by NUL and fields by the ASCII unit separator, emitted with `%x00` / `%x1f`. Subjects, tabs, quotes and unicode cannot break the parse.
3. **Pure analysis.** `analyze()` and `clusterChapters()` take plain data and return plain data. They have no filesystem, clock or git access beyond an injected `now`. That is why the statistics and chapter rules are cheap to test.
4. **Chapters are boundaries, not buckets.** A chapter closes after a tagged commit or after a quiet period (30 days by default). Tagged chapters are named after the release; the rest are named after the month they start in, with `· part 2` when a month repeats.
5. **One file out.** Styles, script and a compact copy of the analysis are inlined into the document. The full analysis is available through `--json`.
6. **Escape at the edge.** Every commit subject, author, tag, path and branch passes through `escapeHtml`; JSON embedded in a script is escaped separately. The tests include hostile commit messages and file names.
7. **Bounded work.** `--max` and `--since` limit history at the git level, the HTML is generated in one pass, and the server serves a single in-memory buffer.

## Project layout

```
timetravel/
├── src/
│   ├── cli.ts          executable entry point
│   ├── main.ts         the command: parse, read, analyze, write/serve
│   ├── args.ts         flag parsing and help text
│   ├── git.ts          git process + log/tag parsers
│   ├── analyze.ts      chapters, cast, hotspots, churn, velocity
│   ├── render.ts       the documentary HTML and SVG
│   ├── styles.ts       inline CSS
│   ├── script.ts       inline browser JavaScript
│   ├── html.ts         escaping and number formatting
│   ├── serve.ts        node:http server
│   ├── open.ts         cross-platform browser launch
│   ├── version.ts      version from package.json
│   ├── types.ts        shared data types
│   └── index.ts        library exports
├── test/               node:test suites
├── .github/workflows/  CI
├── LICENSE
└── package.json
```

## Development

```console
node --test "test/*.test.ts"   # the whole suite
node src/cli.ts --help
node src/cli.ts . --out timetravel.html --open
```

There is no compiler and no bundler. Node strips the TypeScript types on the way in, so the code sticks to erasable syntax (no enums, no namespaces, no parameter properties). Tests use `node:test` and `node:assert/strict`; the integration tests build throwaway git repositories in the system temp directory.

CI runs the suite on Node 24 and smoke-tests the CLI on the checkout.

## License

[MIT](LICENSE) © 2026 Shivang Jindal
