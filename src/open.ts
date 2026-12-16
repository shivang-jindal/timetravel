import { spawn } from "node:child_process";

export interface BrowserCommand {
  command: string;
  args: string[];
}

/** The platform-specific command that opens a URL, kept pure so it can be tested. */
export function browserCommand(platform: string, url: string): BrowserCommand | null {
  switch (platform) {
    case "win32":
      // The empty string is the window title; without it `start` treats the URL as one.
      return { command: "cmd", args: ["/c", "start", "", url] };
    case "darwin":
      return { command: "open", args: [url] };
    case "linux":
    case "freebsd":
    case "openbsd":
    case "netbsd":
      return { command: "xdg-open", args: [url] };
    default:
      return null;
  }
}

/** Best-effort browser launch; a headless machine is not an error. */
export function openUrl(url: string): boolean {
  const spec = browserCommand(process.platform, url);
  if (!spec) return false;
  try {
    const child = spawn(spec.command, spec.args, { detached: true, stdio: "ignore", windowsHide: true });
    child.unref();
    return true;
  } catch {
    return false;
  }
}
