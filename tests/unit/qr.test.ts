import { test } from "node:test";
import assert from "node:assert/strict";
import { extractMachineCode, machineLabelUrl } from "../../src/lib/qr";

test("label URLs are short and stable", () => {
  assert.equal(machineLabelUrl("https://tsai.example.com/", "ABCD2345"), "https://tsai.example.com/m/ABCD2345");
  assert.equal(machineLabelUrl("https://tsai.example.com", "ABCD2345"), "https://tsai.example.com/m/ABCD2345");
});

test("scans of our labels give the machine code, from any host", () => {
  assert.equal(extractMachineCode("https://tsai.example.com/m/ABCD2345"), "ABCD2345");
  assert.equal(extractMachineCode("https://tsai-git-test.vercel.app/m/abcd2345/"), "ABCD2345");
  assert.equal(extractMachineCode("  ABCD-2345 "), "ABCD2345", "bare code typed or encoded");
});

test("other QR codes are rejected", () => {
  assert.equal(extractMachineCode("https://example.com/products/123"), null);
  assert.equal(extractMachineCode("https://example.com/m/not-a-code"), null);
  assert.equal(extractMachineCode("https://example.com/m/ABCD2345/extra"), null);
  assert.equal(extractMachineCode("WIFI:S:shop;T:WPA;P:secret;;"), null);
  assert.equal(extractMachineCode(""), null);
});
