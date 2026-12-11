import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/form";
import { Card, PageHeader } from "@/components/ui";
import { getSite } from "@/lib/data";
import { requirePermission } from "@/lib/session";
import { deleteSite, updateSite } from "../actions";
import { SiteForm } from "../site-form";

export const metadata: Metadata = { title: "Edit site" };

export default async function EditSitePage({ params }: PageProps<"/manage/sites/[id]">) {
  await requirePermission("sites:manage");
  const { id } = await params;
  const site = await getSite(id);
  if (!site) notFound();

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <PageHeader title={`Edit ${site.name}`} back={{ href: "/manage/sites", label: "Sites" }} />
        <SiteForm
          action={updateSite.bind(null, site.id)}
          initial={site}
          submitLabel="Save changes"
          cancelHref="/manage/sites"
        />
      </div>
      <Card className="space-y-3 border-danger/30">
        <h2 className="font-semibold">Delete this site</h2>
        <p className="text-sm text-muted">Only possible once no machines belong to it.</p>
        <DeleteForm
          action={deleteSite.bind(null, site.id)}
          label="Delete site"
          confirmMessage={`Delete ${site.name}? This can't be undone.`}
        />
      </Card>
    </div>
  );
}
