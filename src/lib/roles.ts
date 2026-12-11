/**
 * Who can do what. Kept free of server imports so it can be unit tested and
 * used in client components to hide buttons (the server always re-checks).
 */

export const ROLES = ["admin", "lead", "technician"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  lead: "Lead",
  technician: "Technician",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  admin: "Everything a lead can do, plus manage user accounts.",
  lead: "Manage sites, machine models, machines, labels and (later) documents.",
  technician: "Look up machines, scan QR labels and troubleshoot.",
};

export type Permission =
  | "machines:view"
  | "machines:manage"
  | "sites:manage"
  | "models:manage"
  | "labels:print"
  | "users:manage";

const PERMISSIONS: Record<Role, readonly Permission[]> = {
  technician: ["machines:view"],
  lead: ["machines:view", "machines:manage", "sites:manage", "models:manage", "labels:print"],
  admin: [
    "machines:view",
    "machines:manage",
    "sites:manage",
    "models:manage",
    "labels:print",
    "users:manage",
  ],
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Unknown or missing roles get technician rights, the least privileged. */
export function toRole(value: unknown): Role {
  return isRole(value) ? value : "technician";
}

export function can(role: unknown, permission: Permission): boolean {
  return PERMISSIONS[toRole(role)].includes(permission);
}
