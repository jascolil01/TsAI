import type { Metadata } from "next";
import { ButtonLink, EmptyState, Notice } from "@/components/ui";
import { MachineLabel } from "@/components/machine-label";
import { getAppUrl } from "@/lib/app-url";
import { getMachinesByIds } from "@/lib/data";
import { machineLabelUrl } from "@/lib/qr";
import { qrSvg } from "@/lib/qr-svg";
import { requirePermission } from "@/lib/session";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Label preview" };

const PER_SHEET = 10; // 2 columns × 5 rows of 4 × 2 in on US Letter

// Avery 5163 geometry: 0.5in top/bottom margins, 0.156in sides, 0.188in gap between columns.
const SHEET_CSS = `@page { size: letter; margin: 0.5in 0.156in; }`;
const SINGLE_CSS = `@page { size: 4in 2in; margin: 0; }`;

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size)
    out.push(items.slice(i, i + size));
  return out;
}

export default async function PrintLabelsPage({
  searchParams,
}: PageProps<"/labels/print">) {
  await requirePermission("labels:print");
  const params = await searchParams;
  const ids = (
    Array.isArray(params.ids) ? params.ids : params.ids ? [params.ids] : []
  ).slice(0, 1000);
  const layout = params.layout === "single" ? "single" : "sheet";

  const machines = await getMachinesByIds(ids);
  if (!machines.length) {
    return (
      <EmptyState title="No machines selected">
        <ButtonLink href="/labels" className="mt-4">
          Choose machines
        </ButtonLink>
      </EmptyState>
    );
  }

  const appUrl = await getAppUrl();
  const labels = await Promise.all(
    machines.map(async (m) => ({
      machine: m,
      svg: await qrSvg(machineLabelUrl(appUrl, m.code)),
    })),
  );

  return (
    <div>
      <style>{layout === "single" ? SINGLE_CSS : SHEET_CSS}</style>

      <div className="mb-6 space-y-4 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <PrintButton />
          <ButtonLink href="/labels" variant="secondary">
            Back
          </ButtonLink>
          <span className="text-muted">
            {machines.length} label{machines.length === 1 ? "" : "s"}
            {layout === "sheet"
              ? ` on ${Math.ceil(machines.length / PER_SHEET)} sheet(s)`
              : ""}
          </span>
        </div>
        <Notice>
          In the print dialog, set <strong>Scale</strong> to{" "}
          <strong>100%</strong> (or “Actual size”) and turn <strong>off</strong>{" "}
          headers and footers.
          {layout === "single"
            ? " Choose your label printer and the 4 × 2 in label size."
            : ""}{" "}
          Labels point to <span className="font-mono">{appUrl}</span>.
        </Notice>
      </div>

      {/* On screen the preview scrolls sideways on narrow devices; print is unaffected. */}
      <div className="overflow-x-auto print:overflow-visible">
        {layout === "sheet" ? (
          chunk(labels, PER_SHEET).map((page, i) => (
            <div
              key={i}
              className="mb-8 grid w-fit grid-cols-[4in_4in] gap-x-[0.188in] break-after-page bg-white print:mb-0 print:last:break-after-auto"
            >
              {page.map(({ machine, svg }) => (
                <MachineLabel
                  key={machine.id}
                  machine={machine}
                  svg={svg}
                  className="outline outline-dashed outline-neutral-300 print:outline-none"
                />
              ))}
            </div>
          ))
        ) : (
          <div className="flex flex-col gap-4 print:gap-0">
            {labels.map(({ machine, svg }) => (
              <MachineLabel
                key={machine.id}
                machine={machine}
                svg={svg}
                className="break-after-page outline outline-dashed outline-neutral-300 print:outline-none print:last:break-after-auto"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
