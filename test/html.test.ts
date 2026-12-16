import assert from "node:assert/strict";
import test from "node:test";
import { escapeHtml, escapeJsonForScript, formatCompact, formatNumber } from "../src/html.ts";

test("escapeHtml escapes the five dangerous characters", () => {
  assert.equal(escapeHtml(`<a href="x">Tom & Jerry's</a>`), "&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;");
});

test("escapeHtml leaves safe text alone", () => {
  assert.equal(escapeHtml("plain text 123"), "plain text 123");
});

test("escapeHtml handles null and undefined", () => {
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
});

test("escapeJsonForScript cannot close the script element", () => {
  const escaped = escapeJsonForScript({ subject: "</script><script>alert(1)</script>" });
  assert.equal(escaped.includes("</script>"), false);
  assert.equal(escaped.includes("<script>"), false);
  assert.match(escaped, /\\u003c\/script\\u003e/);
});

test("escapeJsonForScript escapes ampersands and line separators", () => {
  const escaped = escapeJsonForScript("a & b \u2028 c \u2029 d");
  assert.equal(escaped.includes("&"), false);
  assert.equal(escaped.includes("\u2028"), false);
  assert.equal(escaped.includes("\u2029"), false);
});

test("escapeJsonForScript output is valid JSON", () => {
  const value = { message: "</script> & <b> \u2028", list: [1, 2, 3], nested: { ok: true } };
  assert.deepEqual(JSON.parse(escapeJsonForScript(value)), value);
});

test("formatNumber groups thousands", () => {
  assert.equal(formatNumber(0), "0");
  assert.equal(formatNumber(999), "999");
  assert.equal(formatNumber(1_234_567), "1,234,567");
  assert.equal(formatNumber(Number.NaN), "0");
});

test("formatCompact shortens large chart labels", () => {
  assert.equal(formatCompact(0), "0");
  assert.equal(formatCompact(999), "999");
  assert.equal(formatCompact(1_200), "1.2k");
  assert.equal(formatCompact(12_000), "12k");
  assert.equal(formatCompact(2_500_000), "2.5m");
});
