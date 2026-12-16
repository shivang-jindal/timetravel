import assert from "node:assert/strict";
import test from "node:test";
import { serveHtml } from "../src/serve.ts";

test("serves the generated page on an ephemeral port", async () => {
  const handle = await serveHtml("<h1>hello documentary</h1>", { port: 0 });
  try {
    assert.ok(handle.port > 0);
    const response = await fetch(handle.url);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /text\/html/);
    assert.equal(await response.text(), "<h1>hello documentary</h1>");
  } finally {
    await handle.close();
  }
});

test("answers unknown paths with 404", async () => {
  const handle = await serveHtml("<h1>hello</h1>", { port: 0 });
  try {
    const response = await fetch(`${handle.url}missing`);
    assert.equal(response.status, 404);
    assert.equal(await response.text(), "not found\n");
  } finally {
    await handle.close();
  }
});

test("rejects methods other than GET and HEAD", async () => {
  const handle = await serveHtml("<h1>hello</h1>", { port: 0 });
  try {
    const response = await fetch(handle.url, { method: "POST" });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("allow"), "GET, HEAD");
  } finally {
    await handle.close();
  }
});
