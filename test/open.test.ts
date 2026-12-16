import assert from "node:assert/strict";
import test from "node:test";
import { browserCommand } from "../src/open.ts";

test("browserCommand uses start on Windows", () => {
  const spec = browserCommand("win32", "http://127.0.0.1:4317/");
  assert.deepEqual(spec, { command: "cmd", args: ["/c", "start", "", "http://127.0.0.1:4317/"] });
});

test("browserCommand uses open on macOS", () => {
  assert.deepEqual(browserCommand("darwin", "file:///tmp/x.html"), { command: "open", args: ["file:///tmp/x.html"] });
});

test("browserCommand uses xdg-open on Linux", () => {
  assert.deepEqual(browserCommand("linux", "http://localhost/"), { command: "xdg-open", args: ["http://localhost/"] });
});

test("browserCommand declines unknown platforms", () => {
  assert.equal(browserCommand("aix", "http://localhost/"), null);
});
