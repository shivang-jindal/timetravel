import { readFileSync } from "node:fs";

/** The package version, read from package.json so it only lives in one place. */
export const VERSION: string = (() => {
  try {
    const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version?: string };
    return packageJson.version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
})();
