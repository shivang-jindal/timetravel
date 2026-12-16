import assert from "node:assert/strict";
import test from "node:test";
import { analyze, clusterChapters } from "../src/analyze.ts";
import type { Chapter } from "../src/types.ts";
import { commit, repo } from "./helpers.ts";

function chapters(
  commits: Parameters<typeof analyze>[0],
  options: { gapDays?: number; tags?: Map<string, string[]> } = {},
): Chapter[] {
  return analyze(commits, { repo: repo(), gapDays: options.gapDays, tags: options.tags, now: new Date("2024-06-01T00:00:00Z") }).chapters;
}

test("splits a long quiet gap into a new chapter", () => {
  const result = chapters([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-01-05T00:00:00Z"),
    commit("c", "2024-03-01T00:00:00Z"),
  ]);
  assert.equal(result.length, 2);
  assert.deepEqual(result[0].commits.map((entry) => entry.hash), ["a", "b"]);
  assert.deepEqual(result[1].commits.map((entry) => entry.hash), ["c"]);
});

test("keeps commits inside the gap threshold together", () => {
  const result = chapters([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-01-20T00:00:00Z"),
  ]);
  assert.equal(result.length, 1);
});

test("splits exactly at the gap boundary", () => {
  const result = chapters([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-01-31T00:00:00Z"),
  ], { gapDays: 30 });
  assert.equal(result.length, 2);
});

test("ends a chapter on a release tag", () => {
  const tags = new Map([["b", ["v1.0.0"]]]);
  const result = chapters([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-01-02T00:00:00Z"),
    commit("c", "2024-01-03T00:00:00Z"),
  ], { tags });
  assert.equal(result.length, 2);
  assert.equal(result[0].title, "v1.0.0");
  assert.equal(result[0].tag, "v1.0.0");
  assert.deepEqual(result[0].commits.map((entry) => entry.hash), ["a", "b"]);
  assert.deepEqual(result[1].commits.map((entry) => entry.hash), ["c"]);
});

test("names untagged chapters after their first month", () => {
  const result = chapters([
    commit("a", "2024-02-01T00:00:00Z"),
    commit("b", "2024-02-02T00:00:00Z"),
  ]);
  assert.equal(result[0].title, "February 2024");
});

test("disambiguates repeated month titles", () => {
  const result = chapters([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-01-03T00:00:00Z"),
    commit("c", "2024-01-05T00:00:00Z"),
  ], { gapDays: 1 });
  assert.deepEqual(result.map((chapter) => chapter.title), ["January 2024", "January 2024 · part 2", "January 2024 · part 3"]);
});

test("a tag on the first commit still closes the chapter", () => {
  const tags = new Map([["a", ["v0.1.0"]]]);
  const result = chapters([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-01-02T00:00:00Z"),
  ], { tags });
  assert.equal(result.length, 2);
  assert.equal(result[0].title, "v0.1.0");
  assert.equal(result[1].title, "January 2024");
});

test("uses the last tag when a commit carries several", () => {
  const tags = new Map([["a", ["v1.0.0", "v1.1.0"]]]);
  const result = chapters([commit("a", "2024-01-01T00:00:00Z")], { tags });
  assert.equal(result[0].title, "v1.1.0");
});

test("numbers chapters sequentially with stable ids", () => {
  const result = chapters([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-06-01T00:00:00Z"),
  ]);
  assert.deepEqual(result.map((chapter) => chapter.index), [1, 2]);
  assert.deepEqual(result.map((chapter) => chapter.id), ["chapter-1", "chapter-2"]);
});

test("returns no chapters for an empty history", () => {
  assert.deepEqual(chapters([]), []);
});

test("keeps a single commit in one chapter", () => {
  const result = chapters([commit("a", "2024-01-01T00:00:00Z")]);
  assert.equal(result.length, 1);
  assert.equal(result[0].subtitle, "1 commit · 1 voice");
});

test("keeps identical timestamps in one chapter", () => {
  const result = chapters([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-01-01T00:00:00Z"),
  ]);
  assert.equal(result.length, 1);
  assert.equal(result[0].commits.length, 2);
});

test("sorts unordered input before clustering", () => {
  const result = chapters([
    commit("b", "2024-03-01T00:00:00Z"),
    commit("a", "2024-01-01T00:00:00Z"),
  ]);
  assert.deepEqual(result[0].commits.map((entry) => entry.hash), ["a"]);
  assert.deepEqual(result[1].commits.map((entry) => entry.hash), ["b"]);
});

test("clusterChapters accepts already-analyzed commits", () => {
  const analysis = analyze([commit("a", "2024-01-01T00:00:00Z")], { repo: repo(), now: new Date("2024-06-01T00:00:00Z") });
  const result = clusterChapters(analysis.chapters[0].commits, new Map(), 30);
  assert.equal(result.length, 1);
});
