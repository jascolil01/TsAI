import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmSubmitButton } from "@/components/form";
import { Card, PageHeader } from "@/components/ui";
import { getMachine, listLines, listModels, listSites } from "@/lib/data";
import { requirePermission } from "@/lib/session";
import { deleteMachine, updateMachine } from "../../actions";
import { MachineForm } from "../../machine-form";

export const metadata: Metadata = { title: "Edit machine" };

export default async function EditMachinePage({ params }: PageProps<"/machines/[id]/edit">) {
  await requirePermission("machines:manage");
  const { id } = await params;
  const [machine, sites, models, lines] = await Promise.all([
    getMachine(id),
    listSites(),
    listModels(),
    listLines(),
  ]);
  if (!machine) notFound();

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <PageHeader
          title={`Edit ${machine.name}`}
          back={{ href: `/machines/${machine.id}`, label: machine.name }}
        />
        <MachineForm
          action={updateMachine.bind(null, machine.id)}
          sites={sites.map((s) => ({ id: s.id, label: s.name }))}
          models={models.map((m) => ({ id: m.id, label: `${m.manufacturer} ${m.name}` }))}
          lines={lines}
          initial={machine}
          submitLabel="Save changes"
          cancelHref={`/machines/${machine.id}`}
        />
      </div>

      <Card className="space-y-3 border-danger/30">
        <h2 className="font-semibold">Delete this machine</h2>
        <p className="text-sm text-muted">
          Removes the machine from TsAI. Its printed QR label will stop working. This can&apos;t be
          undone.
        </p>
        <form action={deleteMachine.bind(null, machine.id)}>
          <ConfirmSubmitButton
            variant="danger"
            pendingText="Deleting…"
            confirmMessage={`Delete ${machine.name} (${machine.assetNumber})? This can't be undone.`}
          >
            Delete machine
          </ConfirmSubmitButton>
        </form>
      </Card>
    </div>
  );
}
