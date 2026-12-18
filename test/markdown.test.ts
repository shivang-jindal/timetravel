import assert from "node:assert/strict";
import test from "node:test";
import { analyze } from "../src/analyze.ts";
import { renderMarkdown } from "../src/markdown.ts";
import { commit, file, repo } from "./helpers.ts";

function demo() {
  return analyze(
    [
      commit("aaa1111", "2023-01-02T10:00:00Z", {
        author: "Ada Lovelace",
        files: [file("src/a.ts", 10, 2)],
      }),
      commit("bbb2222", "2023-03-05T10:00:00Z", {
        author: "Bob | Builder",
        email: "bob@example.com",
        subject: "Fix the | parser",
        files: [file("src/b.ts", 5, 5)],
      }),
    ],
    {
      repo: repo({ name: "demo" }),
      tags: new Map([["bbb2222", ["v1.0.0"]]]),
      now: new Date("2026-01-01T00:00:00Z"),
      generatedAt: "2026-01-01T00:00:00.000Z",
    },
  );
}

test("markdown: renders headline numbers, chapters, cast and hotspots", () => {
  const markdown = renderMarkdown(demo());
  assert.match(markdown, /^# demo - a git documentary/);
  assert.match(markdown, /## Headline numbers/);
  assert.match(markdown, /\| 2 \| 2 \| 2 \| 22 \|/);
  assert.match(markdown, /## Chapters \(2\)/);
  assert.match(markdown, /### 1\. January 2023/);
  assert.match(markdown, /### 2\. v1\.0\.0/);
  assert.match(markdown, /## Cast/);
  assert.match(markdown, /Bob \\\| Builder/);
  assert.match(markdown, /## Hotspots/);
  assert.match(markdown, /`src\/a\.ts`/);
  assert.match(markdown, /## Biggest commits/);
  assert.match(markdown, /Fix the \\\| parser/);
  assert.match(markdown, /## Releases/);
  assert.match(markdown, /- v1\.0\.0/);
});

test("markdown: an empty history still produces a complete document", () => {
  const markdown = renderMarkdown(
    analyze([], {
      repo: repo(),
      now: new Date("2026-01-01T00:00:00Z"),
      generatedAt: "2026-01-01T00:00:00.000Z",
    }),
  );
  assert.match(markdown, /No commits yet/);
  assert.match(markdown, /_No chapters\._/);
  assert.match(markdown, /_Nobody yet\._/);
  assert.match(markdown, /_No file changes\._/);
  assert.match(markdown, /_No commits\._/);
  assert.doesNotMatch(markdown, /## Releases/);
});
