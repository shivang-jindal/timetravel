import type { FileChange, RawCommit, RepoInfo } from "../src/types.ts";

export function repo(overrides: Partial<RepoInfo> = {}): RepoInfo {
  return {
    name: "demo",
    path: "/tmp/demo",
    branch: "main",
    head: "abc123",
    remote: null,
    ...overrides,
  };
}

export function file(path: string, insertions = 1, deletions = 0): FileChange {
  return { path, insertions, deletions, binary: false };
}

export function binaryFile(path: string): FileChange {
  return { path, insertions: 0, deletions: 0, binary: true };
}

export function commit(hash: string, date: string, overrides: Partial<RawCommit> = {}): RawCommit {
  return {
    hash,
    author: "Ada Lovelace",
    email: "ada@example.com",
    date,
    subject: `Commit ${hash.slice(0, 7)}`,
    parents: [],
    files: [],
    ...overrides,
  };
}
