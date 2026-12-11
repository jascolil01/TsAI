import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink, EmptyState } from "@/components/ui";
import { formatMachineCode, normalizeMachineCode } from "@/lib/codes";
import { getMachineIdByCode } from "@/lib/data";

export const metadata: Metadata = { title: "Machine lookup" };

/**
 * Where QR labels point (/m/ABCD2345). Kept separate from /machines/[id] so
 * app pages can move around later without reprinting labels.
 */
export default async function MachineCodePage({ params }: PageProps<"/m/[code]">) {
  const { code: rawCode } = await params;
  const code = normalizeMachineCode(decodeURIComponent(rawCode));
  const id = code ? await getMachineIdByCode(code) : null;
  if (id) redirect(`/machines/${id}`);

  return (
    <EmptyState title="No machine found for this label">
      <p>
        {code ? (
          <>
            Nothing in TsAI uses the code <span className="font-mono">{formatMachineCode(code)}</span>. The
            machine may have been deleted.
          </>
        ) : (
          "This doesn't look like a TsAI label code."
        )}
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <ButtonLink href="/scan">Scan again</ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Search machines
        </ButtonLink>
      </div>
    </EmptyState>
  );
}
