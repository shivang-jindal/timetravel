import assert from "node:assert/strict";
import test from "node:test";
import { parseGitLog, parseTags } from "../src/git.ts";

const FIELD = "\u001f";
const RECORD = "\u0000";

test("parseGitLog reads header fields, parents and numstat", () => {
  const output = [
    `${RECORD}aaa111${FIELD}Ada Lovelace${FIELD}ada@example.com${FIELD}2024-01-02T03:04:05+00:00${FIELD}${FIELD}Initial commit\n\n10\t0\tsrc/a.ts\n2\t1\tREADME.md\n`,
    `${RECORD}bbb222${FIELD}Grace Hopper${FIELD}grace@example.com${FIELD}2024-02-03T04:05:06+00:00${FIELD}aaa111${FIELD}Fix "quotes" & <tags>\n\n-\t-\tassets/logo.png\n`,
  ].join("");

  const commits = parseGitLog(output);
  assert.equal(commits.length, 2);

  assert.equal(commits[0].hash, "aaa111");
  assert.equal(commits[0].author, "Ada Lovelace");
  assert.equal(commits[0].email, "ada@example.com");
  assert.equal(commits[0].date, "2024-01-02T03:04:05+00:00");
  assert.equal(commits[0].subject, "Initial commit");
  assert.deepEqual(commits[0].parents, []);
  assert.deepEqual(commits[0].files, [
    { path: "src/a.ts", insertions: 10, deletions: 0, binary: false },
    { path: "README.md", insertions: 2, deletions: 1, binary: false },
  ]);

  assert.equal(commits[1].subject, 'Fix "quotes" & <tags>');
  assert.deepEqual(commits[1].parents, ["aaa111"]);
  assert.deepEqual(commits[1].files, [{ path: "assets/logo.png", insertions: 0, deletions: 0, binary: true }]);
});

test("parseGitLog keeps a merge commit with no file changes", () => {
  const output = `${RECORD}merge1${FIELD}Ada${FIELD}ada@example.com${FIELD}2024-01-02T03:04:05Z${FIELD}p1 p2${FIELD}Merge branch 'x'\n`;
  const commits = parseGitLog(output);
  assert.equal(commits.length, 1);
  assert.deepEqual(commits[0].parents, ["p1", "p2"]);
  assert.deepEqual(commits[0].files, []);
});

test("parseGitLog tolerates CRLF output", () => {
  const output = `${RECORD}ccc333${FIELD}Ada${FIELD}ada@example.com${FIELD}2024-01-02T03:04:05Z${FIELD}${FIELD}Windows commit\r\n\r\n3\t2\tsrc/win.ts\r\n`;
  const commits = parseGitLog(output);
  assert.equal(commits.length, 1);
  assert.equal(commits[0].subject, "Windows commit");
  assert.deepEqual(commits[0].files, [{ path: "src/win.ts", insertions: 3, deletions: 2, binary: false }]);
});

test("parseGitLog ignores malformed records and lines", () => {
  const output = [
    `${RECORD}only-a-hash\n`,
    `${RECORD}ok${FIELD}Ada${FIELD}ada@example.com${FIELD}2024-01-02T03:04:05Z${FIELD}${FIELD}Good\nnot-a-numstat\n1\t2\n1\t2\t\n`,
  ].join("");
  const commits = parseGitLog(output);
  assert.equal(commits.length, 1);
  assert.equal(commits[0].hash, "ok");
  assert.deepEqual(commits[0].files, []);
});

test("parseGitLog returns nothing for empty output", () => {
  assert.deepEqual(parseGitLog(""), []);
});

test("parseGitLog keeps a subject containing the field separator", () => {
  const output = `${RECORD}abc${FIELD}Ada${FIELD}ada@example.com${FIELD}2024-01-02T03:04:05Z${FIELD}${FIELD}weird${FIELD}subject\n`;
  const commits = parseGitLog(output);
  assert.equal(commits.length, 1);
  assert.equal(commits[0].subject, `weird${FIELD}subject`);
});

test("parseTags maps lightweight and annotated tags to commits", () => {
  const output = [
    `v1.0.0${FIELD}abc${FIELD}`,
    `v1.1.0${FIELD}def${FIELD}abc`,
    `nightly${FIELD}ghi${FIELD}`,
  ].join("\n");
  const tags = parseTags(output);
  assert.deepEqual(tags.get("abc"), ["v1.0.0", "v1.1.0"]);
  assert.deepEqual(tags.get("ghi"), ["nightly"]);
  assert.equal(tags.has("def"), false);
});

test("parseTags tolerates CRLF and empty lines", () => {
  const tags = parseTags(`v2${FIELD}abc${FIELD}\r\n\r\n`);
  assert.deepEqual(tags.get("abc"), ["v2"]);
});
