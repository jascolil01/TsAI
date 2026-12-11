import "server-only";
import { and, asc, count, eq, ilike, inArray, isNotNull, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { machine, machineModel, site } from "@/db/schema";

export const isUuid = (value: unknown): value is string => z.uuid().safeParse(value).success;

/** Escapes % and _ so a search for "50%" doesn't act as a wildcard. */
function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

// ---------------------------------------------------------------- sites

export async function listSites() {
  return db
    .select({
      id: site.id,
      name: site.name,
      location: site.location,
      machineCount: count(machine.id),
    })
    .from(site)
    .leftJoin(machine, eq(machine.siteId, site.id))
    .groupBy(site.id)
    .orderBy(asc(site.name));
}

export async function getSite(id: string) {
  if (!isUuid(id)) return null;
  const [row] = await db.select().from(site).where(eq(site.id, id)).limit(1);
  return row ?? null;
}

// ---------------------------------------------------------------- models

export async function listModels() {
  return db
    .select({
      id: machineModel.id,
      manufacturer: machineModel.manufacturer,
      name: machineModel.name,
      description: machineModel.description,
      machineCount: count(machine.id),
    })
    .from(machineModel)
    .leftJoin(machine, eq(machine.modelId, machineModel.id))
    .groupBy(machineModel.id)
    .orderBy(asc(machineModel.manufacturer), asc(machineModel.name));
}

export async function getModel(id: string) {
  if (!isUuid(id)) return null;
  const [row] = await db.select().from(machineModel).where(eq(machineModel.id, id)).limit(1);
  return row ?? null;
}

// ---------------------------------------------------------------- machines

const machineColumns = {
  id: machine.id,
  code: machine.code,
  name: machine.name,
  assetNumber: machine.assetNumber,
  line: machine.line,
  serialNumber: machine.serialNumber,
  notes: machine.notes,
  siteId: machine.siteId,
  siteName: site.name,
  modelId: machine.modelId,
  modelManufacturer: machineModel.manufacturer,
  modelName: machineModel.name,
  createdAt: machine.createdAt,
  updatedAt: machine.updatedAt,
};

export type MachineRow = NonNullable<Awaited<ReturnType<typeof getMachine>>>;

export type MachineFilter = {
  q?: string;
  siteId?: string;
  line?: string;
  limit?: number;
};

function machineWhere({ q, siteId, line }: MachineFilter): SQL | undefined {
  const conditions: SQL[] = [];
  if (siteId && isUuid(siteId)) conditions.push(eq(machine.siteId, siteId));
  if (line) conditions.push(eq(machine.line, line));
  const term = q?.trim();
  if (term) {
    const p = likePattern(term);
    const code = term.toUpperCase().replace(/[\s-]/g, "");
    const anyMatch = or(
      ilike(machine.name, p),
      ilike(machine.assetNumber, p),
      ilike(machine.serialNumber, p),
      ilike(machine.line, p),
      ilike(machineModel.name, p),
      ilike(machineModel.manufacturer, p),
      ilike(site.name, p),
      code ? eq(machine.code, code) : undefined,
    );
    if (anyMatch) conditions.push(anyMatch);
  }
  return conditions.length ? and(...conditions) : undefined;
}

export async function searchMachines(filter: MachineFilter) {
  const where = machineWhere(filter);
  const base = () =>
    db
      .select(machineColumns)
      .from(machine)
      .innerJoin(site, eq(machine.siteId, site.id))
      .leftJoin(machineModel, eq(machine.modelId, machineModel.id))
      .where(where);

  const limit = filter.limit ?? 100;
  const [rows, [{ total }]] = await Promise.all([
    base().orderBy(asc(site.name), asc(machine.line), asc(machine.name)).limit(limit),
    db
      .select({ total: count() })
      .from(machine)
      .innerJoin(site, eq(machine.siteId, site.id))
      .leftJoin(machineModel, eq(machine.modelId, machineModel.id))
      .where(where),
  ]);
  return { rows, total };
}

export async function getMachine(id: string) {
  if (!isUuid(id)) return null;
  const [row] = await db
    .select(machineColumns)
    .from(machine)
    .innerJoin(site, eq(machine.siteId, site.id))
    .leftJoin(machineModel, eq(machine.modelId, machineModel.id))
    .where(eq(machine.id, id))
    .limit(1);
  return row ?? null;
}

export async function getMachineIdByCode(code: string): Promise<string | null> {
  const [row] = await db.select({ id: machine.id }).from(machine).where(eq(machine.code, code)).limit(1);
  return row?.id ?? null;
}

export async function getMachinesByIds(ids: string[]) {
  const valid = ids.filter(isUuid);
  if (!valid.length) return [];
  return db
    .select(machineColumns)
    .from(machine)
    .innerJoin(site, eq(machine.siteId, site.id))
    .leftJoin(machineModel, eq(machine.modelId, machineModel.id))
    .where(inArray(machine.id, valid))
    .orderBy(asc(site.name), asc(machine.line), asc(machine.name));
}

export async function countMachines(): Promise<number> {
  const [row] = await db.select({ n: count() }).from(machine);
  return row?.n ?? 0;
}

/** Existing line/area names, for suggestions when typing a new one. */
export async function listLines(siteId?: string) {
  const rows = await db
    .selectDistinct({ siteId: machine.siteId, line: machine.line })
    .from(machine)
    .where(
      and(isNotNull(machine.line), siteId && isUuid(siteId) ? eq(machine.siteId, siteId) : undefined),
    )
    .orderBy(asc(machine.line));
  return rows.filter((r): r is { siteId: string; line: string } => Boolean(r.line));
}
