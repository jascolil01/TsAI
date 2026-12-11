import { test } from "node:test";
import assert from "node:assert/strict";
import { can, isRole, toRole } from "../../src/lib/roles";

test("technicians can only view machines", () => {
  assert.equal(can("technician", "machines:view"), true);
  for (const p of ["machines:manage", "sites:manage", "models:manage", "labels:print", "users:manage"] as const) {
    assert.equal(can("technician", p), false, p);
  }
});

test("leads manage machines, sites, models and labels but not users", () => {
  for (const p of ["machines:view", "machines:manage", "sites:manage", "models:manage", "labels:print"] as const) {
    assert.equal(can("lead", p), true, p);
  }
  assert.equal(can("lead", "users:manage"), false);
});

test("admins can do everything", () => {
  for (const p of ["machines:view", "machines:manage", "sites:manage", "models:manage", "labels:print", "users:manage"] as const) {
    assert.equal(can("admin", p), true, p);
  }
});

test("unknown or missing roles fall back to technician rights", () => {
  assert.equal(toRole(undefined), "technician");
  assert.equal(toRole("user"), "technician");
  assert.equal(toRole("superuser"), "technician");
  assert.equal(can(null, "machines:manage"), false);
  assert.equal(can("Admin", "users:manage"), false, "role names are case-sensitive");
  assert.equal(isRole("lead"), true);
});
