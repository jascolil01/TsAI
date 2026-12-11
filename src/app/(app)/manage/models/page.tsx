import type { Metadata } from "next";
import Link from "next/link";
import { Card, EmptyState, Notice, PageHeader } from "@/components/ui";
import { listModels } from "@/lib/data";
import { requirePermission } from "@/lib/session";
import { createModel } from "./actions";
import { ModelForm } from "./model-form";

export const metadata: Metadata = { title: "Machine models" };

export default async function ModelsPage({ searchParams }: PageProps<"/manage/models">) {
  await requirePermission("models:manage");
  const flags = await searchParams;
  const models = await listModels();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Machine models"
        description="Manufacturer and model. Manuals shared by every unit of a model will attach here in the next phase."
      />
      {flags.saved ? <Notice tone="ok">Model saved.</Notice> : null}
      {flags.deleted ? <Notice tone="ok">Model deleted.</Notice> : null}

      <Card>
        <h2 className="mb-4 font-semibold">Add a model</h2>
        <ModelForm action={createModel} submitLabel="Add model" />
      </Card>

      {models.length === 0 ? (
        <EmptyState title="No models yet">Add your first machine model above.</EmptyState>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
          {models.map((m) => (
            <li key={m.id}>
              <Link href={`/manage/models/${m.id}`} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {m.manufacturer} {m.name}
                  </span>
                  {m.description ? <span className="block truncate text-sm text-muted">{m.description}</span> : null}
                </span>
                <span className="text-sm text-muted">
                  {m.machineCount} machine{m.machineCount === 1 ? "" : "s"}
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
