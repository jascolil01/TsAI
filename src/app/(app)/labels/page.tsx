import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass, ButtonLink, EmptyState, Field, PageHeader, Select } from "@/components/ui";
import { listLines, listSites, searchMachines } from "@/lib/data";
import { formatMachineCode } from "@/lib/codes";
import { requirePermission } from "@/lib/session";
import { LabelPicker } from "./label-picker";

export const metadata: Metadata = { title: "Print labels" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const PICKER_LIMIT = 500;

export default async function LabelsPage({ searchParams }: PageProps<"/labels">) {
  await requirePermission("labels:print");
  const params = await searchParams;
  const siteId = first(params.site);
  const line = first(params.line);

  const [sites, lines, { rows, total }] = await Promise.all([
    listSites(),
    listLines(siteId || undefined),
    searchMachines({ siteId, line, limit: PICKER_LIMIT }),
  ]);
  const lineNames = Array.from(new Set(lines.map((l) => l.line)));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Print QR labels"
        description="Pick machines, then print. Each label is 4 × 2 inches."
      />

      <form action="/labels" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="sm:w-60">
          <Field label="Site" htmlFor="site">
            <Select id="site" name="site" defaultValue={siteId}>
              <option value="">All sites</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="sm:w-60">
          <Field label="Line / area" htmlFor="line">
            <Select id="line" name="line" defaultValue={line}>
              <option value="">All lines</option>
              {lineNames.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <button type="submit" className={buttonClass("secondary")}>
          Filter
        </button>
      </form>

      {total === 0 ? (
        <EmptyState title="No machines to label">
          <p>Add machines first, or change the filter.</p>
          <ButtonLink href="/machines/new" className="mt-4">
            Add a machine
          </ButtonLink>
        </EmptyState>
      ) : (
        <form action="/labels/print" className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">Print on</legend>
            <label className="flex min-h-11 items-start gap-3 rounded-lg border border-line bg-surface p-3">
              <input type="radio" name="layout" value="sheet" defaultChecked className="mt-1 h-5 w-5" />
              <span>
                <span className="block font-medium">Label sheets (10 per page)</span>
                <span className="block text-sm text-muted">
                  Letter-size 4 × 2 in sheets, such as Avery 5163 / 8163. Use weatherproof or
                  polyester labels on the shop floor.
                </span>
              </span>
            </label>
            <label className="flex min-h-11 items-start gap-3 rounded-lg border border-line bg-surface p-3">
              <input type="radio" name="layout" value="single" className="mt-1 h-5 w-5" />
              <span>
                <span className="block font-medium">Label printer (one per label)</span>
                <span className="block text-sm text-muted">4 × 2 in labels on a Brother, Zebra, DYMO or similar.</span>
              </span>
            </label>
          </fieldset>

          <LabelPicker total={rows.length}>
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {rows.map((m) => (
                <li key={m.id}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2 hover:bg-subtle">
                    <input type="checkbox" name="ids" value={m.id} className="h-5 w-5 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{m.name}</span>
                      <span className="block truncate text-sm text-muted">
                        Asset {m.assetNumber} · {m.siteName}
                        {m.line ? ` · ${m.line}` : ""}
                      </span>
                    </span>
                    <span className="hidden font-mono text-xs text-muted sm:block">{formatMachineCode(m.code)}</span>
                  </label>
                </li>
              ))}
            </ul>
          </LabelPicker>
          {total > rows.length ? (
            <p className="text-sm text-muted">
              Showing the first {rows.length} of {total}. Filter by site or line to see the rest.
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button type="submit" className={buttonClass("primary")}>
              Preview selected labels
            </button>
            <Link href="/" className={buttonClass("secondary")}>
              Cancel
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
