import { execFileSync } from "node:child_process";
import { basename, resolve } from "node:path";
import type { FileChange, RawCommit, RepoInfo } from "./types.ts";

const RECORD = "\u0000";
const FIELD = "\u001f";

interface GitOptions {
  /** Return an empty string instead of throwing when git exits non-zero. */
  allowFailure?: boolean;
}

/**
 * Run git in a repository. This is the only place in the project that shells
 * out; everything downstream is pure data.
 */
export function git(repoPath: string, args: string[], options: GitOptions = {}): string {
  try {
    return execFileSync("git", ["-C", repoPath, ...args], {
      encoding: "utf8",
      maxBuffer: 512 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
  } catch (error) {
    if (options.allowFailure) return "";
    const failure = error as { stderr?: Buffer | string; message?: string };
    const stderr = failure.stderr ? failure.stderr.toString().trim() : "";
    throw new Error(stderr || failure.message || `git ${args.join(" ")} failed`);
  }
}

export function isGitRepo(repoPath: string): boolean {
  try {
    return git(repoPath, ["rev-parse", "--is-inside-work-tree"], { allowFailure: true }).trim() === "true";
  } catch {
    return false;
  }
}

export function readRepoInfo(repoPath: string): RepoInfo {
  const requested = resolve(repoPath);
  const root = git(requested, ["rev-parse", "--show-toplevel"], { allowFailure: true }).trim() || requested;
  const branchRaw = git(root, ["rev-parse", "--abbrev-ref", "HEAD"], { allowFailure: true }).trim();
  const head = git(root, ["rev-parse", "HEAD"], { allowFailure: true }).trim() || null;
  const remote = git(root, ["config", "--get", "remote.origin.url"], { allowFailure: true }).trim() || null;
  return {
    name: basename(root),
    path: root,
    branch: branchRaw && branchRaw !== "HEAD" ? branchRaw : "detached",
    head,
    remote,
  };
}

export interface ReadCommitsOptions {
  since?: string;
  max?: number;
}

/**
 * Read history with `git log`. Fields are separated by the ASCII unit
 * separator and records by NUL, so commit subjects containing tabs, quotes or
 * pipes cannot break the parse.
 */
export function readCommits(repoPath: string, options: ReadCommitsOptions = {}): RawCommit[] {
  if (!git(repoPath, ["rev-parse", "--verify", "--quiet", "HEAD"], { allowFailure: true }).trim()) {
    return [];
  }
  const format = `%x00%H%x1f%an%x1f%ae%x1f%aI%x1f%P%x1f%s`;
  const args = ["-c", "core.quotePath=false", "log", "--no-color", `--pretty=format:${format}`, "--numstat"];
  if (options.since) args.push(`--since=${options.since}`);
  if (options.max !== undefined) args.push(`--max-count=${options.max}`);
  return parseGitLog(git(repoPath, args));
}

function stripCarriageReturn(line: string): string {
  return line.endsWith("\r") ? line.slice(0, -1) : line;
}

/** Parse the output of `git log --pretty=format:<record format> --numstat`. */
export function parseGitLog(output: string): RawCommit[] {
  const commits: RawCommit[] = [];
  for (const chunk of output.split(RECORD)) {
    const body = chunk.replace(/^\r?\n/, "");
    if (!body.trim()) continue;
    const lines = body.split("\n");
    const header = stripCarriageReturn(lines.shift() ?? "");
    if (!header) continue;

    const fields = header.split(FIELD);
    if (fields.length < 6) continue;
    const hash = fields[0];
    const author = fields[1];
    const email = fields[2];
    const date = fields[3];
    const parentsRaw = fields[4];
    const subject = fields.slice(5).join(FIELD);
    if (!hash) continue;

    const files: FileChange[] = [];
    for (const rawLine of lines) {
      const line = stripCarriageReturn(rawLine);
      if (!line.trim()) continue;
      const columns = line.split("\t");
      if (columns.length < 3) continue;
      const [insertionsRaw, deletionsRaw, ...pathParts] = columns;
      const path = pathParts.join("\t");
      if (!path) continue;
      const binary = insertionsRaw === "-" || deletionsRaw === "-";
      files.push({
        path,
        insertions: binary ? 0 : Number.parseInt(insertionsRaw, 10) || 0,
        deletions: binary ? 0 : Number.parseInt(deletionsRaw, 10) || 0,
        binary,
      });
    }

    commits.push({
      hash,
      author,
      email,
      date,
      subject,
      parents: parentsRaw ? parentsRaw.split(" ").filter(Boolean) : [],
      files,
    });
  }
  return commits;
}

/** Map commit hash -> tag names, using annotated tags' peeled commit when present. */
export function parseTags(output: string): Map<string, string[]> {
  const tags = new Map<string, string[]>();
  for (const rawLine of output.split("\n")) {
    const line = stripCarriageReturn(rawLine);
    if (!line) continue;
    const [name, object, peeled] = line.split(FIELD);
    if (!name) continue;
    const commit = (peeled || object || "").trim();
    if (!commit) continue;
    const existing = tags.get(commit);
    if (existing) existing.push(name);
    else tags.set(commit, [name]);
  }
  return tags;
}

export function readTags(repoPath: string): Map<string, string[]> {
  const output = git(repoPath, [
    "for-each-ref",
    "--sort=creatordate",
    "--format=%(refname:short)%1f%(objectname)%1f%(*objectname)",
    "refs/tags",
  ], { allowFailure: true });
  return parseTags(output);
}
