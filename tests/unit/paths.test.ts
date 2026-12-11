import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../../src/lib/paths";

test("keeps paths inside the app", () => {
  assert.equal(safeNextPath("/m/ABCD2345"), "/m/ABCD2345");
  assert.equal(safeNextPath("/machines?q=press"), "/machines?q=press");
});

test("blocks redirects to other sites", () => {
  assert.equal(safeNextPath("https://evil.example.com"), "/");
  assert.equal(safeNextPath("//evil.example.com"), "/");
  assert.equal(safeNextPath("/\\evil.example.com"), "/");
  assert.equal(safeNextPath(undefined), "/");
  assert.equal(safeNextPath(null), "/");
});
