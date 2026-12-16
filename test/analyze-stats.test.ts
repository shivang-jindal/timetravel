import assert from "node:assert/strict";
import test from "node:test";
import { analyze } from "../src/analyze.ts";
import { binaryFile, commit, file, repo } from "./helpers.ts";

const NOW = new Date("2024-06-01T00:00:00Z");

function run(commits: Parameters<typeof analyze>[0], tags?: Map<string, string[]>) {
  return analyze(commits, { repo: repo(), now: NOW, tags });
}

function closeTo(actual: number, expected: number, epsilon = 1e-9): void {
  assert.ok(Math.abs(actual - expected) <= epsilon, `expected ${actual} to be within ${epsilon} of ${expected}`);
}

test("orders commits chronologically and reports first and last", () => {
  const result = run([
    commit("ccc", "2024-04-01T00:00:00Z"),
    commit("aaa", "2024-01-01T00:00:00Z"),
    commit("bbb", "2024-02-01T00:00:00Z"),
  ]);
  assert.equal(result.stats.firstCommit, "2024-01-01T00:00:00Z");
  assert.equal(result.stats.lastCommit, "2024-04-01T00:00:00Z");
  assert.deepEqual(result.chapters.map((chapter) => chapter.commits[0].hash), ["aaa", "bbb", "ccc"]);
});

test("totals insertions, deletions and churn", () => {
  const result = run([
    commit("a", "2024-01-01T00:00:00Z", { files: [file("a.ts", 10, 2), file("b.ts", 5, 1)] }),
    commit("b", "2024-01-02T00:00:00Z", { files: [file("a.ts", 3, 4)] }),
  ]);
  assert.equal(result.stats.insertions, 18);
  assert.equal(result.stats.deletions, 7);
  assert.equal(result.stats.churn, 25);
});

test("counts unique files and per-author totals", () => {
  const result = run([
    commit("a", "2024-01-01T00:00:00Z", { files: [file("a.ts", 1, 0), file("b.ts", 1, 0)] }),
    commit("b", "2024-01-02T00:00:00Z", { author: "Grace", email: "grace@example.com", files: [file("a.ts", 2, 0)] }),
  ]);
  assert.equal(result.stats.files, 2);
  assert.equal(result.cast.length, 2);
  assert.equal(result.cast[0].commits, 1);
  assert.equal(result.hotspots[0].path, "a.ts");
  assert.equal(result.hotspots[0].touches, 2);
  assert.equal(result.hotspots[0].authors, 2);
});

test("merges authors by email and keeps the most common name", () => {
  const result = run([
    commit("a", "2024-01-01T00:00:00Z", { author: "Ada" }),
    commit("b", "2024-01-02T00:00:00Z", { author: "A. Lovelace" }),
    commit("c", "2024-01-03T00:00:00Z", { author: "Ada" }),
  ]);
  assert.equal(result.cast.length, 1);
  assert.equal(result.cast[0].name, "Ada");
  assert.equal(result.cast[0].commits, 3);
  assert.equal(result.cast[0].commitShare, 1);
});

test("computes commit and line shares", () => {
  const result = run([
    commit("a", "2024-01-01T00:00:00Z", { files: [file("a.ts", 100, 10)] }),
    commit("b", "2024-01-02T00:00:00Z", { files: [file("a.ts", 100, 10)] }),
    commit("c", "2024-01-03T00:00:00Z", { author: "Grace", email: "grace@example.com", files: [file("b.ts", 20, 10)] }),
  ]);
  assert.equal(result.cast[0].name, "Ada Lovelace");
  closeTo(result.cast[0].commitShare, 2 / 3);
  closeTo(result.cast[0].lineShare, 220 / 250);
  closeTo(result.cast[1].commitShare, 1 / 3);
  closeTo(result.cast[1].lineShare, 30 / 250);
});

test("fills quiet months in the velocity series", () => {
  const result = run([
    commit("a", "2024-01-15T00:00:00Z", { files: [file("a.ts", 5, 0)] }),
    commit("b", "2024-04-02T00:00:00Z", { files: [file("a.ts", 2, 3)] }),
  ]);
  assert.deepEqual(result.velocity.map((month) => month.month), ["2024-01", "2024-02", "2024-03", "2024-04"]);
  assert.deepEqual(result.velocity.map((month) => month.commits), [1, 0, 0, 1]);
  assert.equal(result.velocity[1].insertions, 0);
});

test("computes active days, span and pace", () => {
  const result = run([
    commit("a", "2024-01-01T01:00:00Z"),
    commit("b", "2024-01-01T23:00:00Z"),
    commit("c", "2024-01-02T01:00:00Z"),
  ]);
  assert.equal(result.stats.activeDays, 2);
  assert.equal(result.stats.spanDays, 1);
  assert.equal(result.stats.commitsPerMonth, 3);
});

test("handles binary files without line counts", () => {
  const result = run([commit("a", "2024-01-01T00:00:00Z", { files: [binaryFile("logo.png")] })]);
  assert.equal(result.stats.churn, 0);
  assert.equal(result.cast[0].lineShare, 0);
  assert.equal(result.hotspots[0].path, "logo.png");
  assert.equal(result.hotspots[0].touches, 1);
  assert.equal(result.biggest[0].churn, 0);
});

test("caps biggest commits at ten and sorts by churn", () => {
  const commits = Array.from({ length: 12 }, (_, index) =>
    commit(`c${index}`, `2024-01-${String(index + 1).padStart(2, "0")}T00:00:00Z`, { files: [file("f.ts", index + 1, 0)] }));
  const result = run(commits);
  assert.equal(result.biggest.length, 10);
  assert.equal(result.biggest[0].insertions, 12);
  for (let index = 1; index < result.biggest.length; index += 1) {
    assert.ok(result.biggest[index - 1].churn >= result.biggest[index].churn);
  }
});

test("sorts hotspots by touches, then churn", () => {
  const result = run([
    commit("a", "2024-01-01T00:00:00Z", { files: [file("shared.ts", 1, 0), file("rare.ts", 1, 0)] }),
    commit("b", "2024-01-02T00:00:00Z", { files: [file("shared.ts", 1, 0)] }),
    commit("c", "2024-01-03T00:00:00Z", { files: [file("shared.ts", 100, 0)] }),
  ]);
  assert.equal(result.hotspots[0].path, "shared.ts");
  assert.equal(result.hotspots[0].touches, 3);
  assert.equal(result.hotspots[0].churn, 102);
});

test("survives an empty history", () => {
  const result = run([]);
  assert.equal(result.stats.commits, 0);
  assert.equal(result.stats.authors, 0);
  assert.equal(result.stats.files, 0);
  assert.equal(result.stats.churn, 0);
  assert.equal(result.stats.firstCommit, null);
  assert.equal(result.stats.lastCommit, null);
  assert.equal(result.stats.spanDays, 0);
  assert.equal(result.stats.ageDays, 0);
  assert.equal(result.stats.activeDays, 0);
  assert.equal(result.stats.commitsPerMonth, 0);
  assert.deepEqual(result.chapters, []);
  assert.deepEqual(result.cast, []);
  assert.deepEqual(result.hotspots, []);
  assert.deepEqual(result.velocity, []);
  assert.deepEqual(result.biggest, []);
  assert.equal(JSON.stringify(result).includes("NaN"), false);
});

test("handles a single commit", () => {
  const result = analyze([commit("a", "2024-01-01T00:00:00Z")], { repo: repo(), now: new Date("2024-01-02T00:00:00Z") });
  assert.equal(result.stats.spanDays, 0);
  assert.equal(result.stats.ageDays, 1);
  assert.equal(result.stats.commitsPerMonth, 1);
  assert.equal(result.chapters.length, 1);
  assert.equal(result.velocity.length, 1);
});

test("clamps age for a commit dated in the future", () => {
  const result = analyze([commit("a", "2024-06-01T00:00:00Z")], { repo: repo(), now: new Date("2024-01-01T00:00:00Z") });
  assert.equal(result.stats.ageDays, 0);
});

test("deduplicates release names", () => {
  const tags = new Map<string, string[]>([
    ["a", ["v1.0.0"]],
    ["b", ["v1.0.0", "v1.1.0"]],
  ]);
  const result = run([commit("a", "2024-01-01T00:00:00Z"), commit("b", "2024-01-02T00:00:00Z")], tags);
  assert.deepEqual(result.releases, ["v1.0.0", "v1.1.0"]);
  assert.equal(result.stats.releases, 2);
});

test("counts active days in UTC", () => {
  const result = run([
    commit("a", "2024-01-01T00:30:00Z"),
    commit("b", "2024-01-01T23:30:00Z"),
    commit("c", "2024-01-02T00:30:00Z"),
  ]);
  assert.equal(result.stats.activeDays, 2);
});

test("divides commits by touched months", () => {
  const result = run([
    commit("a", "2024-01-01T00:00:00Z"),
    commit("b", "2024-02-01T00:00:00Z"),
    commit("c", "2024-02-02T00:00:00Z"),
  ]);
  assert.equal(result.velocity.length, 2);
  assert.equal(result.stats.commitsPerMonth, 1.5);
});
