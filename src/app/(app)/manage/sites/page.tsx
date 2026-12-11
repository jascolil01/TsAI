import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, Notice, PageHeader } from "@/components/ui";
import { listSites } from "@/lib/data";
import { requirePermission } from "@/lib/session";
import { createSite } from "./actions";
import { SiteForm } from "./site-form";

export const metadata: Metadata = { title: "Sites" };

export default async function SitesPage({ searchParams }: PageProps<"/manage/sites">) {
  await requirePermission("sites:manage");
  const flags = await searchParams;
  const sites = await listSites();

  return (
    <div className="space-y-6">
      <PageHeader title="Sites" description="Plants or facilities. Every machine belongs to one." />
      {flags.saved ? <Notice tone="ok">Site saved.</Notice> : null}
      {flags.deleted ? <Notice tone="ok">Site deleted.</Notice> : null}

      <Card>
        <h2 className="mb-4 font-semibold">Add a site</h2>
        <SiteForm action={createSite} submitLabel="Add site" />
      </Card>

      {sites.length === 0 ? (
        <EmptyState title="No sites yet">Add your first site above.</EmptyState>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {sites.map((s) => (
            <li key={s.id}>
              <Link href={`/manage/sites/${s.id}`} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{s.name}</span>
                  {s.location ? <span className="block truncate text-sm text-muted">{s.location}</span> : null}
                </span>
                <span className="text-sm text-muted">
                  {s.machineCount} machine{s.machineCount === 1 ? "" : "s"}
                </span>
                <span aria-hidden="true" className="text-muted">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
