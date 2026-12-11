import type { Metadata } from "next";
import Link from "next/link";
import { WrenchIcon } from "@/components/logo";
import { buttonClass, ButtonLink, Card, EmptyState, Input, Notice, PageHeader, Select } from "@/components/ui";
import { formatMachineCode } from "@/lib/codes";
import { countMachines, listModels, listSites, searchMachines } from "@/lib/data";
import { can } from "@/lib/roles";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Machines" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function MachinesPage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const params = await searchParams;
  const q = first(params.q).slice(0, 100);
  const siteId = first(params.site);
  const canManage = can(user.role, "machines:manage");

  const [sites, { rows, total }, totalMachines] = await Promise.all([
    listSites(),
    searchMachines({ q, siteId }),
    countMachines(),
  ]);
  const filtering = Boolean(q || siteId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Machines"
        description="Find a machine by name, asset number, label code, model or line."
        actions={
          <>
            <ButtonLink href="/scan" variant={canManage ? "secondary" : "primary"}>
              Scan QR label
            </ButtonLink>
            {canManage ? <ButtonLink href="/machines/new">Add machine</ButtonLink> : null}
          </>
        }
      />

      {params.denied ? <Notice tone="danger">You don&apos;t have permission to open that page.</Notice> : null}
      {params.deleted ? <Notice tone="ok">Machine deleted.</Notice> : null}

      {totalMachines === 0 ? (
        canManage ? (
          <GettingStarted hasSites={sites.length > 0} hasModels={(await listModels()).length > 0} />
        ) : (
          <EmptyState title="No machines yet">
            A lead or admin needs to add machines before you can look them up.
          </EmptyState>
        )
      ) : (
        <>
          <form role="search" className="flex flex-col gap-2 sm:flex-row" action="/">
            <label htmlFor="q" className="sr-only">
              Search machines
            </label>
            <Input
              id="q"
              name="q"
              type="search"
              placeholder="Search machines…"
              defaultValue={q}
              enterKeyHint="search"
              className="sm:flex-1"
            />
            {sites.length > 1 ? (
              <>
                <label htmlFor="site" className="sr-only">
                  Site
                </label>
                <Select id="site" name="site" defaultValue={siteId} className="sm:w-56">
                  <option value="">All sites</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </>
            ) : null}
            <div className="flex gap-2">
              <button type="submit" className={buttonClass("primary", "flex-1 sm:flex-none")}>
                Search
              </button>
              {filtering ? (
                <Link href="/" className={buttonClass("ghost")}>
                  Clear
                </Link>
              ) : null}
            </div>
          </form>

          <p className="text-sm text-muted" aria-live="polite">
            {total === 0
              ? "No machines match."
              : total > rows.length
                ? `Showing ${rows.length} of ${total} machines. Search to narrow it down.`
                : `${total} machine${total === 1 ? "" : "s"}`}
          </p>

          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {rows.map((m) => (
              <li key={m.id}>
                <Link
                  href={`/machines/${m.id}`}
                  className="flex min-h-20 items-center gap-4 rounded-xl border border-line bg-surface p-4 hover:border-accent/50 hover:bg-subtle"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-subtle text-muted">
                    <WrenchIcon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{m.name}</span>
                    <span className="block truncate text-sm text-muted">
                      Asset {m.assetNumber} · {m.siteName}
                      {m.line ? ` · ${m.line}` : ""}
                    </span>
                    <span className="block truncate text-sm text-muted">
                      {m.modelName ? `${m.modelManufacturer} ${m.modelName}` : "No model set"}
                    </span>
                  </span>
                  <span className="hidden shrink-0 font-mono text-xs text-muted sm:block">
                    {formatMachineCode(m.code)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function GettingStarted({ hasSites, hasModels }: { hasSites: boolean; hasModels: boolean }) {
  const steps = [
    {
      done: hasSites,
      title: "Add your sites",
      body: "The plants or facilities your machines are in.",
      href: "/manage/sites",
      cta: "Add sites",
    },
    {
      done: hasModels,
      title: "Add machine models (optional)",
      body: "Manufacturer and model, e.g. “Haas VF-2”. Manuals shared by every unit of a model will attach here.",
      href: "/manage/models",
      cta: "Add models",
    },
    {
      done: false,
      title: "Add your pilot machines",
      body: "Name, asset number, site and line for each machine.",
      href: "/machines/new",
      cta: "Add a machine",
    },
    {
      done: false,
      title: "Print QR labels and stick them on the machines",
      body: "Techs scan the label to open that machine in TsAI.",
      href: "/labels",
      cta: "Print labels",
    },
  ];
  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Get started</h2>
        <p className="text-muted">Four steps to set up your pilot.</p>
      </div>
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-wrap items-center gap-3 rounded-lg border border-line p-3">
            <span
              className={
                s.done
                  ? "inline-flex h-8 w-8 items-center justify-center rounded-full bg-ok-soft font-semibold text-ok"
                  : "inline-flex h-8 w-8 items-center justify-center rounded-full bg-subtle font-semibold"
              }
              aria-label={s.done ? "Done" : `Step ${i + 1}`}
            >
              {s.done ? "✓" : i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{s.title}</span>
              <span className="block text-sm text-muted">{s.body}</span>
            </span>
            <ButtonLink href={s.href} variant={s.done ? "ghost" : "secondary"}>
              {s.cta}
            </ButtonLink>
          </li>
        ))}
      </ol>
    </Card>
  );
}
