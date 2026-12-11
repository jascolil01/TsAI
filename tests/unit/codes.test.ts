import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  formatMachineCode,
  generateMachineCode,
  normalizeMachineCode,
} from "../../src/lib/codes";

test("generated codes use only unambiguous characters", () => {
  for (let i = 0; i < 2000; i++) {
    const code = generateMachineCode();
    assert.equal(code.length, CODE_LENGTH);
    for (const ch of code) assert.ok(CODE_ALPHABET.includes(ch), `unexpected ${ch} in ${code}`);
    assert.doesNotMatch(code, /[01ILO]/);
  }
});

test("generated codes don't repeat in practice", () => {
  const seen = new Set(Array.from({ length: 5000 }, generateMachineCode));
  assert.equal(seen.size, 5000);
});

test("normalize accepts typed variations and rejects junk", () => {
  assert.equal(normalizeMachineCode("abcd-2345"), "ABCD2345");
  assert.equal(normalizeMachineCode(" ABCD 2345 "), "ABCD2345");
  assert.equal(normalizeMachineCode("ABCD234"), null, "too short");
  assert.equal(normalizeMachineCode("ABCD23456"), null, "too long");
  assert.equal(normalizeMachineCode("ABCD0O1I"), null, "ambiguous characters");
  assert.equal(normalizeMachineCode(""), null);
});

test("format splits the code for printing", () => {
  assert.equal(formatMachineCode("ABCD2345"), "ABCD-2345");
});
