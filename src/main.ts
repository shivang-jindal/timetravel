import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { HELP, UsageError, parseArgs, type CliOptions } from "./args.ts";
import { analyze } from "./analyze.ts";
import { isGitRepo, readCommits, readRepoInfo, readTags } from "./git.ts";
import { renderMarkdown } from "./markdown.ts";
import { openUrl } from "./open.ts";
import { renderDocumentary } from "./render.ts";
import { serveHtml, type ServeHandle } from "./serve.ts";
import { VERSION } from "./version.ts";

export interface CliIO {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

const defaultIO: CliIO = {
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
};

function writeOut(file: string, contents: string): void {
  const target = resolve(file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents, "utf8");
}

function line(text: string): string {
  return `${text}\n`;
}

function isErrno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: unknown }).code === code;
}

/**
 * The whole command, minus process.exit, so the CLI stays straightforward and
 * every decision is visible in one place. Returns the process exit code.
 */
export async function runCli(argv: string[], io: CliIO = defaultIO): Promise<number> {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    if (error instanceof UsageError) {
      io.stderr(line(`timetravel: ${error.message}`));
      io.stderr(line("Run timetravel --help for usage."));
      return 2;
    }
    throw error;
  }

  if (options.help) {
    io.stdout(HELP);
    return 0;
  }
  if (options.version) {
    io.stdout(line(`timetravel ${VERSION}`));
    return 0;
  }

  const repoPath = resolve(options.repoPath);
  try {
    if (!isGitRepo(repoPath)) {
      io.stderr(line(`timetravel: ${repoPath} is not a git repository`));
      return 1;
    }

    const repo = readRepoInfo(repoPath);
    const allTags = readTags(repo.path);
    const commits = readCommits(repo.path, {
      since: options.since,
      max: options.max,
      author: options.author,
      path: options.path,
    });
    if (commits.length === 0) {
      io.stderr(line("timetravel: no commits matched; the documentary will be empty"));
    }
    const included = new Set(commits.map((commit) => commit.hash));
    const tags = new Map([...allTags].filter(([hash]) => included.has(hash)));

    const now = new Date();
    const generatedAt = now.toISOString();
    let analysis = analyze(commits, { repo, tags, now, generatedAt, gapDays: options.gap });

    if (options.chapter !== undefined) {
      const selected = analysis.chapters[options.chapter - 1];
      if (!selected) {
        throw new Error(
          `chapter ${options.chapter} not found (the documentary has ${analysis.chapters.length} chapter(s))`,
        );
      }
      const hashes = new Set(selected.commits.map((commit) => commit.hash));
      const chapterTags = new Map([...tags].filter(([hash]) => hashes.has(hash)));
      analysis = analyze(selected.commits, { repo, tags: chapterTags, now, generatedAt, gapDays: options.gap });
    }

    if (options.json) {
      const json = `${JSON.stringify(analysis, null, 2)}\n`;
      if (options.out) {
        writeOut(options.out, json);
        io.stdout(line(`timetravel: wrote ${resolve(options.out)}`));
        if (options.open) openUrl(pathToFileURL(resolve(options.out)).href);
      } else {
        io.stdout(json);
      }
      return 0;
    }

    if (options.markdown) {
      const markdown = `${renderMarkdown(analysis)}\n`;
      if (options.out) {
        writeOut(options.out, markdown);
        io.stdout(line(`timetravel: wrote ${resolve(options.out)}`));
        if (options.open) openUrl(pathToFileURL(resolve(options.out)).href);
      } else {
        io.stdout(markdown);
      }
      return 0;
    }

    const html = renderDocumentary(analysis, { theme: options.theme });

    if (options.serve) {
      const port = Number(process.env.PORT) || 4317;
      let server: ServeHandle;
      try {
        server = await serveHtml(html, { port });
      } catch (error) {
        if (isErrno(error, "EADDRINUSE")) {
          throw new Error(`port ${port} is already in use; set PORT to another port`);
        }
        throw error;
      }
      io.stdout(line(`timetravel: serving ${server.url} (press Ctrl+C to stop)`));
      if (options.open) openUrl(server.url);
      await new Promise<void>((resolveStop) => {
        const stop = () => {
          void server.close().finally(() => resolveStop());
        };
        process.once("SIGINT", stop);
        process.once("SIGTERM", stop);
      });
      return 0;
    }

    const out = options.out ?? "timetravel.html";
    writeOut(out, html);
    const kilobytes = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
    io.stdout(line(`timetravel: wrote ${resolve(out)} (${kilobytes} KB · ${analysis.stats.commits} commits · ${analysis.chapters.length} chapters)`));
    if (options.open) openUrl(pathToFileURL(resolve(out)).href);
    return 0;
  } catch (error) {
    io.stderr(line(`timetravel: ${error instanceof Error ? error.message : String(error)}`));
    return 1;
  }
}
