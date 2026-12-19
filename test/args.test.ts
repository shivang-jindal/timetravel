import assert from "node:assert/strict";
import test from "node:test";
import { UsageError, parseArgs } from "../src/args.ts";

test("defaults to the current repository and HTML", () => {
  const options = parseArgs([]);
  assert.equal(options.repoPath, ".");
  assert.equal(options.out, undefined);
  assert.equal(options.since, undefined);
  assert.equal(options.max, undefined);
  assert.equal(options.author, undefined);
  assert.equal(options.path, undefined);
  assert.equal(options.gap, undefined);
  assert.equal(options.chapter, undefined);
  assert.equal(options.json, false);
  assert.equal(options.serve, false);
  assert.equal(options.open, false);
  assert.equal(options.help, false);
  assert.equal(options.version, false);
});

test("accepts a repository path", () => {
  assert.equal(parseArgs(["../my-repo"]).repoPath, "../my-repo");
});

test("accepts --out with a separate value", () => {
  assert.equal(parseArgs(["--out", "history.html"]).out, "history.html");
});

test("accepts --out=value", () => {
  assert.equal(parseArgs(["--out=docs/history.html"]).out, "docs/history.html");
});

test("accepts --since as an opaque git date", () => {
  assert.equal(parseArgs(["--since", "2 weeks ago"]).since, "2 weeks ago");
  assert.equal(parseArgs(["--since=2023-01-01"]).since, "2023-01-01");
});

test("accepts a positive --max", () => {
  assert.equal(parseArgs(["--max", "25"]).max, 25);
  assert.equal(parseArgs(["--max=1"]).max, 1);
});

test("accepts --author and --path as opaque values", () => {
  assert.equal(parseArgs(["--author", "Ada"]).author, "Ada");
  assert.equal(parseArgs(["--author=ada@example.com"]).author, "ada@example.com");
  assert.equal(parseArgs(["--path", "src/"]).path, "src/");
  assert.equal(parseArgs(["--path=src/app.ts"]).path, "src/app.ts");
});

test("rejects empty --author and --path values", () => {
  assert.throws(() => parseArgs(["--author="]), /needs a value/);
  assert.throws(() => parseArgs(["--author", " "]), /non-empty pattern/);
  assert.throws(() => parseArgs(["--path="]), /needs a value/);
  assert.throws(() => parseArgs(["--path", " "]), /non-empty path/);
});

test("rejects invalid --max values", () => {
  for (const value of ["0", "-3", "1.5", "abc", ""]) {
    assert.throws(() => parseArgs([`--max=${value}`]), UsageError);
  }
});

test("accepts positive --gap and --chapter", () => {
  assert.equal(parseArgs(["--gap", "7"]).gap, 7);
  assert.equal(parseArgs(["--chapter=2"]).chapter, 2);
});

test("accepts a theme", () => {
  assert.equal(parseArgs([]).theme, "dark");
  assert.equal(parseArgs(["--theme", "light"]).theme, "light");
  assert.equal(parseArgs(["--theme=auto"]).theme, "auto");
  assert.throws(() => parseArgs(["--theme", "sepia"]), /dark, light or auto/);
});

test("rejects invalid --gap and --chapter values", () => {
  for (const value of ["0", "-1", "1.5", "abc"]) {
    assert.throws(() => parseArgs([`--gap=${value}`]), /positive integer/);
    assert.throws(() => parseArgs([`--chapter=${value}`]), /positive integer/);
  }
});

test("toggles boolean flags", () => {
  assert.equal(parseArgs(["--json"]).json, true);
  assert.equal(parseArgs(["--markdown"]).markdown, true);
  assert.equal(parseArgs(["--serve"]).serve, true);
  assert.equal(parseArgs(["--open"]).open, true);
  const options = parseArgs(["--serve", "--open"]);
  assert.equal(options.serve, true);
  assert.equal(options.open, true);
});

test("rejects unknown options", () => {
  assert.throws(() => parseArgs(["--nope"]), /unknown option/);
});

test("rejects missing option values", () => {
  assert.throws(() => parseArgs(["--out"]), /needs a value/);
  assert.throws(() => parseArgs(["--since"]), /needs a value/);
  assert.throws(() => parseArgs(["--max"]), /needs a value/);
});

test("rejects values on boolean flags", () => {
  assert.throws(() => parseArgs(["--json=yes"]), /does not take a value/);
});

test("rejects an empty --out", () => {
  assert.throws(() => parseArgs(["--out="]), /needs a value/);
});

test("rejects an empty --since", () => {
  assert.throws(() => parseArgs(["--since="]), /non-empty date/);
});

test("recognizes help and version", () => {
  assert.equal(parseArgs(["--help"]).help, true);
  assert.equal(parseArgs(["-h"]).help, true);
  assert.equal(parseArgs(["--version"]).version, true);
  assert.equal(parseArgs(["-v"]).version, true);
});

test("treats everything after -- as positional", () => {
  const options = parseArgs(["--json", "--", "--weird-repo"]);
  assert.equal(options.repoPath, "--weird-repo");
  assert.equal(options.json, true);
});

test("rejects more than one repository path", () => {
  assert.throws(() => parseArgs(["one", "two"]), /at most one repository path/);
});

test("rejects --serve together with --json", () => {
  assert.throws(() => parseArgs(["--serve", "--json"]), /cannot be combined/);
});

test("rejects --markdown combined with --json or --serve", () => {
  assert.throws(() => parseArgs(["--markdown", "--json"]), /cannot be combined/);
  assert.throws(() => parseArgs(["--markdown", "--serve"]), /cannot be combined/);
});

test("allows a positional after flags", () => {
  const options = parseArgs(["--max", "5", "repo"]);
  assert.equal(options.repoPath, "repo");
  assert.equal(options.max, 5);
});
