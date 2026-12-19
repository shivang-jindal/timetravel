import assert from "node:assert/strict";
import test from "node:test";
import { analyze } from "../src/analyze.ts";
import { formatDate, formatRange, initials, renderDocumentary, truncate } from "../src/render.ts";
import { binaryFile, commit, file, repo } from "./helpers.ts";

const NOW = new Date("2024-06-01T00:00:00Z");

function fixture() {
  const commits = [
    commit("a".repeat(40), "2024-01-02T00:00:00Z", {
      author: 'Ada "The Countess" <Lovelace>',
      email: "ada@example.com",
      subject: "Initial <script>alert(1)</script> & friends",
      files: [file("src/<img src=x>.ts", 12, 3), binaryFile("assets/logo.png")],
    }),
    commit("b".repeat(40), "2024-03-05T00:00:00Z", {
      author: "Grace Hopper",
      email: "grace@example.com",
      subject: "Ship the release",
      files: [file("README.md", 4, 1)],
    }),
  ];
  const tags = new Map([[commits[1].hash, ["v1.0.0"]]]);
  return analyze(commits, { repo: repo({ name: "demo-repo", path: "/tmp/demo & co" }), tags, now: NOW });
}

test("renderDocumentary produces a complete HTML document", () => {
  const html = renderDocumentary(fixture());
  assert.match(html, /^<!doctype html>/);
  assert.match(html, /<html lang="en" data-theme="dark">/);
  assert.match(html, /<meta name="viewport"/);
  assert.match(html, /<title>demo-repo · a git documentary<\/title>/);
  assert.match(html, /<style>/);
  assert.match(html, /<\/html>\s*$/);
});

test("theme option drives the document colour scheme", () => {
  const light = renderDocumentary(fixture(), { theme: "light" });
  assert.match(light, /<html lang="en" data-theme="light">/);
  assert.match(light, /<meta name="color-scheme" content="light">/);
  assert.ok(light.includes('html[data-theme="light"]'));
  assert.ok(light.includes("--bg: #f7f8fb"));

  const auto = renderDocumentary(fixture(), { theme: "auto" });
  assert.match(auto, /data-theme="auto"/);
  assert.match(auto, /<meta name="color-scheme" content="dark light">/);
  assert.ok(auto.includes("@media (prefers-color-scheme: light)"));
  assert.ok(auto.includes('html[data-theme="auto"]'));

  const dark = renderDocumentary(fixture());
  assert.match(dark, /<meta name="color-scheme" content="dark">/);
  assert.equal(dark.includes("prefers-color-scheme: light"), false);
});

test("renders every chapter, card and rail link", () => {
  const analysis = fixture();
  const html = renderDocumentary(analysis);
  assert.equal(analysis.chapters.length, 2);
  assert.ok(html.includes("January 2024"));
  assert.ok(html.includes("v1.0.0"));
  assert.equal((html.match(/data-chapter="/g) ?? []).length, 2);
  assert.equal((html.match(/data-rail="/g) ?? []).length, 2);
  assert.equal((html.match(/class="commit"/g) ?? []).length, 2);
});

test("escapes hostile commit subjects, authors and file paths", () => {
  const html = renderDocumentary(fixture());
  assert.equal(html.includes("<script>alert(1)</script>"), false);
  assert.ok(html.includes("Initial &lt;script&gt;alert(1)&lt;/script&gt; &amp; friends"));
  assert.ok(html.includes("&quot;The Countess&quot; &lt;Lovelace&gt;"));
  assert.ok(html.includes("src/&lt;img src=x&gt;.ts"));
  assert.equal(html.includes("<img src=x>"), false);
});

test("has exactly two inline scripts and no external assets", () => {
  const html = renderDocumentary(fixture());
  assert.equal((html.match(/<script\b/g) ?? []).length, 2);
  assert.equal(/<script[^>]*\bsrc=/.test(html), false);
  assert.equal(/<link\b/.test(html), false);
  assert.equal(/@import/.test(html), false);
  assert.equal(/https?:\/\//.test(html), false);
  assert.equal(/<img\b/.test(html), false);
  assert.equal(/<iframe\b/.test(html), false);
});

test("embeds valid, escaped JSON data", () => {
  const html = renderDocumentary(fixture());
  const match = html.match(/<script type="application\/json" id="timetravel-data">([\s\S]*?)<\/script>/);
  assert.ok(match);
  const raw = match[1];
  assert.equal(raw.includes("</script>"), false);
  const data = JSON.parse(raw) as {
    schema: string;
    repo: { name: string };
    chapters: Array<{ commits: number }>;
    cast: unknown[];
  };
  assert.equal(data.schema, "timetravel/v1");
  assert.equal(data.repo.name, "demo-repo");
  assert.equal(data.chapters.length, 2);
  assert.equal(data.chapters[0].commits, 1);
  assert.equal(data.cast.length, 2);
});

test("ships reduced-motion support and keyboard navigation", () => {
  const html = renderDocumentary(fixture());
  assert.ok(html.includes("prefers-reduced-motion"));
  assert.ok(html.includes('id="shortcuts"'));
  assert.ok(html.includes("data-help"));
  assert.ok(html.includes('case "ArrowDown"'));
  assert.ok(html.includes('data-progress'));
});

test("renders an empty documentary without NaN", () => {
  const html = renderDocumentary(analyze([], { repo: repo(), now: NOW }));
  assert.ok(html.includes("The sky is empty"));
  assert.ok(html.includes("No churn to chart"));
  assert.ok(html.includes("No cast"));
  assert.ok(html.includes("No hotspots"));
  assert.ok(html.includes("Jump to the numbers"));
  assert.equal(html.includes("NaN"), false);
});

test("shows formatted totals in the hero", () => {
  const analysis = fixture();
  const html = renderDocumentary(analysis);
  assert.ok(html.includes("Lines changed"));
  assert.ok(html.includes(String(analysis.stats.churn)));
  assert.ok(html.includes("demo-repo"));
});

test("formatDate is UTC and stable", () => {
  assert.equal(formatDate("2024-01-02T23:30:00-05:00"), "Jan 3, 2024");
  assert.equal(formatDate("not a date"), "not a date");
});

test("formatRange collapses a single day", () => {
  assert.equal(formatRange("2024-01-02T00:00:00Z", "2024-01-02T12:00:00Z"), "Jan 2, 2024");
  assert.equal(formatRange("2024-01-02T00:00:00Z", "2024-02-03T00:00:00Z"), "Jan 2, 2024 → Feb 3, 2024");
});

test("initials handles one, two and zero names", () => {
  assert.equal(initials("Ada Lovelace"), "AL");
  assert.equal(initials("Ada"), "A");
  assert.equal(initials("   "), "?");
});

test("truncate keeps short strings and folds long ones", () => {
  assert.equal(truncate("abcdef", 10), "abcdef");
  assert.equal(truncate("abcdef", 4), "abc…");
});
