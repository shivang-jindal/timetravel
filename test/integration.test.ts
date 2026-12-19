import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import test, { type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

function git(cwd: string, args: string[], env: Record<string, string> = {}): string {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function commitFiles(
  cwd: string,
  message: string,
  date: string,
  files: Record<string, string>,
  author: { name: string; email: string } = { name: "Ada", email: "ada@example.com" },
): void {
  for (const [path, contents] of Object.entries(files)) {
    const target = join(cwd, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, contents);
  }
  git(cwd, ["add", "-A"]);
  git(
    cwd,
    ["-c", `user.name=${author.name}`, "-c", `user.email=${author.email}`, "commit", "-q", "-m", message],
    {
      GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_DATE: date,
    },
  );
}

function makeRepo(t: TestContext): string {
  const dir = mkdtempSync(join(tmpdir(), "timetravel-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  git(dir, ["init", "-q", "-b", "main"]);
  commitFiles(dir, "Start the clock", "2023-01-02T10:00:00Z", { "clock.txt": "tick\n" });
  commitFiles(dir, "Add a second hand", "2023-02-10T10:00:00Z", { "clock.txt": "tick\ntock\n" });
  commitFiles(dir, "Ship v1.0.0", "2024-03-05T10:00:00Z", { "README.md": "hello\n" });
  git(dir, ["tag", "v1.0.0"]);
  return dir;
}

function runCli(args: string[]): string {
  return execFileSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
}

test("--json analyzes a real git repository", (t) => {
  const dir = makeRepo(t);
  const output = runCli([dir, "--json"]);
  const data = JSON.parse(output) as {
    schema: string;
    repo: { name: string };
    stats: { commits: number; insertions: number };
    chapters: Array<{ tag: string | null }>;
    cast: Array<{ commits: number }>;
  };
  assert.equal(data.schema, "timetravel/v1");
  assert.equal(data.repo.name, basename(dir));
  assert.equal(data.stats.commits, 3);
  assert.ok(data.stats.insertions > 0);
  assert.equal(data.chapters.length, 3);
  assert.equal(data.chapters.at(-1)?.tag, "v1.0.0");
  assert.equal(data.cast[0].commits, 3);
});

test("--json --out writes machine-readable output to a file", (t) => {
  const dir = makeRepo(t);
  const out = join(dir, "history.json");
  runCli([dir, "--json", "--out", out]);
  assert.ok(existsSync(out));
  const data = JSON.parse(readFileSync(out, "utf8")) as { stats: { commits: number } };
  assert.equal(data.stats.commits, 3);
});

test("--theme light writes a light page", (t) => {
  const dir = makeRepo(t);
  const out = join(dir, "light.html");
  runCli([dir, "--theme", "light", "--out", out]);
  const html = readFileSync(out, "utf8");
  assert.match(html, /data-theme="light"/);
  assert.match(html, /html\[data-theme="light"\]/);
});

test("--max limits history and --out writes the documentary", (t) => {
  const dir = makeRepo(t);
  const out = join(dir, "history.html");
  runCli([dir, "--max", "2", "--out", out]);
  assert.ok(existsSync(out));
  const html = readFileSync(out, "utf8");
  assert.match(html, /^<!doctype html>/);
  assert.ok(html.includes("Ship v1.0.0"));
  assert.ok(html.includes("Add a second hand"));
  assert.equal(html.includes("Start the clock"), false);
  assert.ok(html.length > 20_000);
});

test("--since filters old commits", (t) => {
  const dir = makeRepo(t);
  const data = JSON.parse(runCli([dir, "--json", "--since", "2024-01-01"])) as {
    stats: { commits: number };
    chapters: Array<{ title: string }>;
  };
  assert.equal(data.stats.commits, 1);
  assert.equal(data.chapters[0].title, "v1.0.0");
});

test("--author filters commits and the cast", (t) => {
  const dir = makeRepo(t);
  commitFiles(
    dir,
    "Bob winds the clock",
    "2024-04-01T10:00:00Z",
    { "clock.txt": "tick\ntock\ntack\n" },
    { name: "Bob", email: "bob@example.com" },
  );
  const data = JSON.parse(runCli([dir, "--json", "--author", "Bob"])) as {
    stats: { commits: number; authors: number };
    cast: Array<{ name: string }>;
    chapters: Array<{ title: string }>;
  };
  assert.equal(data.stats.commits, 1);
  assert.equal(data.stats.authors, 1);
  assert.equal(data.cast[0].name, "Bob");
  assert.equal(data.chapters.length, 1);
});

test("--markdown prints and writes a summary", (t) => {
  const dir = makeRepo(t);
  const output = runCli([dir, "--markdown"]);
  assert.match(output, /# .* - a git documentary/);
  assert.match(output, /## Chapters \(3\)/);
  assert.match(output, /## Cast/);

  const out = join(dir, "history.md");
  runCli([dir, "--markdown", "--out", out]);
  assert.ok(existsSync(out));
  assert.match(readFileSync(out, "utf8"), /## Hotspots/);
});

test("--path limits commits and file stats to a path", (t) => {
  const dir = makeRepo(t);
  const data = JSON.parse(runCli([dir, "--json", "--path", "clock.txt"])) as {
    stats: { commits: number; files: number; releases: number };
    hotspots: Array<{ path: string }>;
  };
  assert.equal(data.stats.commits, 2);
  assert.equal(data.stats.files, 1);
  assert.equal(data.stats.releases, 0, "the tag commit does not touch clock.txt");
  assert.deepEqual(data.hotspots.map((hotspot) => hotspot.path), ["clock.txt"]);
});

test("--gap changes how chapters are cut", (t) => {
  const dir = makeRepo(t);
  const wide = JSON.parse(runCli([dir, "--json", "--gap", "500"])) as {
    stats: { commits: number };
    chapters: unknown[];
  };
  assert.equal(wide.stats.commits, 3);
  assert.equal(wide.chapters.length, 1);

  const narrow = JSON.parse(runCli([dir, "--json", "--gap", "1"])) as { chapters: unknown[] };
  assert.equal(narrow.chapters.length, 3);
});

test("--chapter renders one chapter as a standalone documentary", (t) => {
  const dir = makeRepo(t);
  const data = JSON.parse(runCli([dir, "--json", "--chapter", "2"])) as {
    stats: { commits: number; releases: number };
    chapters: Array<{ title: string }>;
    cast: unknown[];
  };
  assert.equal(data.stats.commits, 1);
  assert.equal(data.stats.releases, 0);
  assert.equal(data.chapters.length, 1);
  assert.equal(data.chapters[0].title, "February 2023");
  assert.equal(data.cast.length, 1);
});

test("--chapter out of range exits 1", (t) => {
  const dir = makeRepo(t);
  const result = spawnSync(process.execPath, [CLI, dir, "--chapter", "9"], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /chapter 9 not found/);
});

test("exits 1 outside a git repository", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "timetravel-empty-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [CLI, dir], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /not a git repository/);
});

test("exits 2 on a usage error", () => {
  const result = spawnSync(process.execPath, [CLI, "--max", "0"], { encoding: "utf8" });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /positive integer/);
});
