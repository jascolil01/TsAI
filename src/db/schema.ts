import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Sign-in tables (managed by Better Auth). Column sets follow Better Auth's
// core schema plus its admin plugin (role, banned, ban*, impersonatedBy).
// ---------------------------------------------------------------------------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  // admin plugin
  role: text("role"),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires", { withTimezone: true }),
  // app field: language the AI should answer in (BCP 47 code, e.g. "en", "es")
  language: text("language").default("en"),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // admin plugin
    impersonatedBy: text("impersonated_by"),
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/** Failed sign-in attempts, used to slow down password guessing. */
export const loginFailure = pgTable(
  "login_failure",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("login_failure_email_created_idx").on(t.email, t.createdAt)],
);

// ---------------------------------------------------------------------------
// App tables
// ---------------------------------------------------------------------------

/** A plant or facility. */
export const site = pgTable(
  "site",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    location: text("location"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("site_name_unique").on(sql`lower(${t.name})`)],
);

/**
 * A machine model (e.g. "Haas VF-2"). Manuals shared by every unit of a model
 * will attach here in phase 2; documents for one specific unit attach to the
 * machine instead.
 */
export const machineModel = pgTable(
  "machine_model",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    manufacturer: text("manufacturer").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("machine_model_unique").on(sql`lower(${t.manufacturer})`, sql`lower(${t.name})`),
  ],
);

/** One physical machine on the floor. */
export const machine = pgTable(
  "machine",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Short code printed on the QR label; never changes once printed. */
    code: text("code").notNull().unique(),
    assetNumber: text("asset_number").notNull(),
    name: text("name").notNull(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => site.id, { onDelete: "restrict" }),
    /** Production line, cell or area within the site. */
    line: text("line"),
    modelId: uuid("model_id").references(() => machineModel.id, { onDelete: "restrict" }),
    serialNumber: text("serial_number"),
    notes: text("notes"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("machine_asset_number_unique").on(sql`lower(${t.assetNumber})`),
    index("machine_site_id_idx").on(t.siteId),
    index("machine_model_id_idx").on(t.modelId),
  ],
);

export const siteRelations = relations(site, ({ many }) => ({
  machines: many(machine),
}));

export const machineModelRelations = relations(machineModel, ({ many }) => ({
  machines: many(machine),
}));

export const machineRelations = relations(machine, ({ one }) => ({
  site: one(site, { fields: [machine.siteId], references: [site.id] }),
  model: one(machineModel, { fields: [machine.modelId], references: [machineModel.id] }),
}));
