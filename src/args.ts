import { isTheme, type Theme } from "./types.ts";

export interface CliOptions {
  repoPath: string;
  /** Undefined means "use the command's own default" (stdout for --json, timetravel.html for HTML). */
  out?: string;
  since?: string;
  max?: number;
  /** Git `--author` pattern (regex). */
  author?: string;
  /** Git pathspec: only commits touching this file or directory. */
  path?: string;
  /** Quiet period in days that starts a new chapter. */
  gap?: number;
  /** Render only this chapter (1-based) as a standalone documentary. */
  chapter?: number;
  /** Colour scheme of the generated HTML. */
  theme: Theme;
  json: boolean;
  markdown: boolean;
  serve: boolean;
  open: boolean;
  help: boolean;
  version: boolean;
}

/** A problem with the command line, as opposed to a runtime failure. */
export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

export const HELP = `timetravel - your git history, as an interactive documentary

Usage:
  timetravel [repoPath] [options]

Options:
  --out <file>    Write the result to <file>
                  (HTML default: timetravel.html; JSON default: stdout)
  --since <date>  Only include commits after <date> (anything git understands)
  --max <n>       Include at most <n> commits
  --author <pat>  Only include commits whose author matches <pat> (git regex)
  --path <path>   Only include commits touching <path> (file, directory or pathspec)
  --gap <days>    Days of quiet that start a new chapter (default: 30)
  --chapter <n>   Render only chapter n (1-based) as a standalone documentary
  --theme <name>  dark | light | auto (default: dark; auto follows the system)
  --json          Print the analysis as JSON instead of HTML
  --markdown      Print a Markdown summary instead of HTML
  --serve         Serve the documentary on http://127.0.0.1:4317
  --open          Open the result in your browser
  -h, --help      Show this help
  -v, --version   Show the version

The only requirements are Node 24+ and git. Nothing is installed, nothing is
compiled, and the generated page makes no network requests.

Examples:
  timetravel
  timetravel ../my-repo --since 2023-01-01 --out history.html --open
  timetravel --serve --open
  timetravel --json --max 50 > history.json
`;

function takeValue(argv: string[], index: number, inline: string | undefined, flag: string): { value: string; next: number } {
  if (inline !== undefined) {
    if (inline === "") throw new UsageError(`${flag} needs a value`);
    return { value: inline, next: index };
  }
  const value = argv[index + 1];
  if (value === undefined) throw new UsageError(`${flag} needs a value`);
  return { value, next: index + 1 };
}

function rejectValue(inline: string | undefined, flag: string): void {
  if (inline !== undefined) throw new UsageError(`${flag} does not take a value`);
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    repoPath: ".",
    theme: "dark",
    json: false,
    markdown: false,
    serve: false,
    open: false,
    help: false,
    version: false,
  };
  const positionals: string[] = [];
  let flagsDone = false;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (flagsDone || argument === "-" || !argument.startsWith("-")) {
      positionals.push(argument);
      continue;
    }
    if (argument === "--") {
      flagsDone = true;
      continue;
    }

    const equals = argument.indexOf("=");
    const flag = equals === -1 ? argument : argument.slice(0, equals);
    const inline = equals === -1 ? undefined : argument.slice(equals + 1);

    switch (flag) {
      case "--out": {
        const { value, next } = takeValue(argv, index, inline, flag);
        options.out = value;
        index = next;
        break;
      }
      case "--since": {
        if (inline === "") throw new UsageError("--since needs a non-empty date");
        const { value, next } = takeValue(argv, index, inline, flag);
        if (!value.trim()) throw new UsageError("--since needs a non-empty date");
        options.since = value;
        index = next;
        break;
      }
      case "--max": {
        const { value, next } = takeValue(argv, index, inline, flag);
        const max = Number(value);
        if (!Number.isInteger(max) || max <= 0) throw new UsageError("--max expects a positive integer");
        options.max = max;
        index = next;
        break;
      }
      case "--author": {
        const { value, next } = takeValue(argv, index, inline, flag);
        if (!value.trim()) throw new UsageError("--author needs a non-empty pattern");
        options.author = value;
        index = next;
        break;
      }
      case "--path": {
        const { value, next } = takeValue(argv, index, inline, flag);
        if (!value.trim()) throw new UsageError("--path needs a non-empty path");
        options.path = value;
        index = next;
        break;
      }
      case "--gap": {
        const { value, next } = takeValue(argv, index, inline, flag);
        const gap = Number(value);
        if (!Number.isInteger(gap) || gap <= 0) throw new UsageError("--gap expects a positive integer");
        options.gap = gap;
        index = next;
        break;
      }
      case "--chapter": {
        const { value, next } = takeValue(argv, index, inline, flag);
        const chapter = Number(value);
        if (!Number.isInteger(chapter) || chapter <= 0) throw new UsageError("--chapter expects a positive integer");
        options.chapter = chapter;
        index = next;
        break;
      }
      case "--theme": {
        const { value, next } = takeValue(argv, index, inline, flag);
        if (!isTheme(value)) throw new UsageError(`--theme expects dark, light or auto (got "${value}")`);
        options.theme = value;
        index = next;
        break;
      }
      case "--json":
        rejectValue(inline, flag);
        options.json = true;
        break;
      case "--markdown":
        rejectValue(inline, flag);
        options.markdown = true;
        break;
      case "--serve":
        rejectValue(inline, flag);
        options.serve = true;
        break;
      case "--open":
        rejectValue(inline, flag);
        options.open = true;
        break;
      case "-h":
      case "--help":
        rejectValue(inline, flag);
        options.help = true;
        break;
      case "-v":
      case "--version":
        rejectValue(inline, flag);
        options.version = true;
        break;
      default:
        throw new UsageError(`unknown option: ${flag}`);
    }
  }

  if (positionals.length > 1) throw new UsageError(`expected at most one repository path, got ${positionals.length}`);
  if (positionals[0] !== undefined) options.repoPath = positionals[0];
  if (options.serve && options.json) throw new UsageError("--serve and --json cannot be combined");
  if (options.serve && options.markdown) throw new UsageError("--serve and --markdown cannot be combined");
  if (options.json && options.markdown) throw new UsageError("--json and --markdown cannot be combined");
  return options;
}
