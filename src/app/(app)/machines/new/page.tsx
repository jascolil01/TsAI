import type { Metadata } from "next";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";
import { listLines, listModels, listSites } from "@/lib/data";
import { requirePermission } from "@/lib/session";
import { createMachine } from "../actions";
import { MachineForm } from "../machine-form";

export const metadata: Metadata = { title: "Add machine" };

export default async function NewMachinePage() {
  await requirePermission("machines:manage");
  const [sites, models, lines] = await Promise.all([listSites(), listModels(), listLines()]);

  return (
    <div className="max-w-3xl">
      <PageHeader title="Add machine" back={{ href: "/", label: "Machines" }} />
      {sites.length === 0 ? (
        <EmptyState title="Add a site first">
          <p>Every machine belongs to a site (plant or facility).</p>
          <ButtonLink href="/manage/sites" className="mt-4">
            Add a site
          </ButtonLink>
        </EmptyState>
      ) : (
        <MachineForm
          action={createMachine}
          sites={sites.map((s) => ({ id: s.id, label: s.name }))}
          models={models.map((m) => ({ id: m.id, label: `${m.manufacturer} ${m.name}` }))}
          lines={lines}
          submitLabel="Add machine"
          cancelHref="/"
        />
      )}
    </div>
  );
}
