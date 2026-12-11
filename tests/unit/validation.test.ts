import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createUserSchema,
  formToObject,
  isForeignKeyViolation,
  isUniqueViolation,
  keepValues,
  machineSchema,
  setupSchema,
  violatedConstraint,
} from "../../src/lib/validation";

const SITE = "6f1c1f9e-3c1a-4b5e-9a49-1c2d3e4f5a6b";

test("machine: blank optional fields become null and text is trimmed", () => {
  const r = machineSchema.parse({
    name: "  Press 4 ",
    assetNumber: "A-1001",
    siteId: SITE,
    line: "",
    modelId: "",
    serialNumber: "  ",
    notes: undefined,
  });
  assert.deepEqual(r, {
    name: "Press 4",
    assetNumber: "A-1001",
    siteId: SITE,
    line: null,
    modelId: null,
    serialNumber: null,
    notes: null,
  });
});

test("machine: required fields and ids are checked", () => {
  const r = machineSchema.safeParse({ name: " ", assetNumber: "", siteId: "nope", modelId: "also-nope" });
  assert.equal(r.success, false);
  const fields = Object.keys(r.error!.flatten().fieldErrors).sort();
  assert.deepEqual(fields, ["assetNumber", "modelId", "name", "siteId"]);
});

test("setup: passwords must match and be long enough", () => {
  const base = { name: "Pat", email: "Pat@Example.com" };
  assert.equal(setupSchema.safeParse({ ...base, password: "short", confirmPassword: "short" }).success, false);
  assert.equal(
    setupSchema.safeParse({ ...base, password: "long-enough-1", confirmPassword: "different-1" }).success,
    false,
  );
  const ok = setupSchema.parse({ ...base, password: "long-enough-1", confirmPassword: "long-enough-1" });
  assert.equal(ok.email, "pat@example.com", "emails are lowercased");
});

test("create user: only known roles", () => {
  const base = { name: "Sam", email: "sam@example.com", password: "abcdefghij" };
  assert.equal(createUserSchema.safeParse({ ...base, role: "lead" }).success, true);
  assert.equal(createUserSchema.safeParse({ ...base, role: "superadmin" }).success, false);
});

test("keepValues never echoes passwords back to the browser", () => {
  assert.deepEqual(keepValues({ email: "a@b.c", password: "x", confirmPassword: "y", newPassword: "z" }), {
    email: "a@b.c",
  });
});

test("formToObject keeps the first string value of each field", () => {
  const fd = new FormData();
  fd.append("name", "Press");
  fd.append("name", "ignored");
  fd.append("file", new Blob(["x"]));
  assert.deepEqual(formToObject(fd), { name: "Press" });
});

test("database errors are recognised directly or wrapped", () => {
  assert.equal(isUniqueViolation({ code: "23505" }), true);
  assert.equal(isUniqueViolation({ cause: { code: "23505", constraint: "site_name_unique" } }), true);
  assert.equal(violatedConstraint({ cause: { code: "23505", constraint: "site_name_unique" } }), "site_name_unique");
  assert.equal(isForeignKeyViolation({ cause: { code: "23503" } }), true);
  assert.equal(isUniqueViolation(new Error("boom")), false);
  assert.equal(isUniqueViolation(null), false);
});
