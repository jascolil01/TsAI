import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MachineLabel } from "@/components/machine-label";
import { Badge, ButtonLink, Card, DetailList, Notice, PageHeader } from "@/components/ui";
import { getAppUrl } from "@/lib/app-url";
import { formatMachineCode } from "@/lib/codes";
import { getMachine } from "@/lib/data";
import { machineLabelUrl } from "@/lib/qr";
import { qrSvg } from "@/lib/qr-svg";
import { can } from "@/lib/roles";
import { requireUser } from "@/lib/session";

export async function generateMetadata({ params }: PageProps<"/machines/[id]">): Promise<Metadata> {
  const { id } = await params;
  const machine = await getMachine(id);
  return { title: machine?.name ?? "Machine" };
}

export default async function MachinePage({ params, searchParams }: PageProps<"/machines/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const flags = await searchParams;
  const machine = await getMachine(id);
  if (!machine) notFound();

  const canManage = can(user.role, "machines:manage");
  const svg = await qrSvg(machineLabelUrl(await getAppUrl(), machine.code));

  return (
    <div className="space-y-6">
      <PageHeader
        back={{ href: "/", label: "Machines" }}
        title={machine.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>Asset {machine.assetNumber}</span>
            <Badge>{formatMachineCode(machine.code)}</Badge>
          </span>
        }
        actions={
          canManage ? (
            <>
              <ButtonLink href={`/labels/print?ids=${machine.id}`} variant="secondary">
                Print label
              </ButtonLink>
              <ButtonLink href={`/machines/${machine.id}/edit`} variant="secondary">
                Edit
              </ButtonLink>
            </>
          ) : null
        }
      />

      {flags.created ? <Notice tone="ok">Machine added. Print its QR label when you&apos;re ready.</Notice> : null}
      {flags.saved ? <Notice tone="ok">Changes saved.</Notice> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <Card>
          <DetailList
            items={[
              { label: "Site", value: machine.siteName },
              { label: "Line / area", value: machine.line },
              {
                label: "Model",
                value: machine.modelName ? `${machine.modelManufacturer} ${machine.modelName}` : null,
              },
              { label: "Serial number", value: machine.serialNumber },
              { label: "Label code", value: <span className="font-mono">{formatMachineCode(machine.code)}</span> },
              { label: "Last updated", value: machine.updatedAt.toLocaleDateString("en-US", { dateStyle: "medium" }) },
            ]}
          />
          {machine.notes ? (
            <div className="mt-5 border-t border-line pt-4">
              <h2 className="text-sm text-muted">Notes</h2>
              <p className="mt-1 whitespace-pre-wrap">{machine.notes}</p>
            </div>
          ) : null}
        </Card>

        <div className="space-y-2">
          <h2 className="text-sm text-muted">QR label preview</h2>
          <div className="w-fit max-w-full overflow-x-auto rounded-lg border border-line">
            <MachineLabel machine={machine} svg={svg} />
          </div>
        </div>
      </div>

      <Card className="bg-subtle">
        <h2 className="font-semibold">Coming next</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          <li>Manuals, schematics and PLC programs for this machine</li>
          <li>AI troubleshooting chat that cites the exact page it used</li>
          <li>Repair history: what fixed this machine last time</li>
        </ul>
      </Card>
    </div>
  );
}
