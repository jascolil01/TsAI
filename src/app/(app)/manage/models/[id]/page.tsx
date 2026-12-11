import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/form";
import { Card, PageHeader } from "@/components/ui";
import { getModel } from "@/lib/data";
import { requirePermission } from "@/lib/session";
import { deleteModel, updateModel } from "../actions";
import { ModelForm } from "../model-form";

export const metadata: Metadata = { title: "Edit model" };

export default async function EditModelPage({ params }: PageProps<"/manage/models/[id]">) {
  await requirePermission("models:manage");
  const { id } = await params;
  const model = await getModel(id);
  if (!model) notFound();
  const label = `${model.manufacturer} ${model.name}`;

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <PageHeader title={`Edit ${label}`} back={{ href: "/manage/models", label: "Machine models" }} />
        <ModelForm
          action={updateModel.bind(null, model.id)}
          initial={model}
          submitLabel="Save changes"
          cancelHref="/manage/models"
        />
      </div>
      <Card className="space-y-3 border-danger/30">
        <h2 className="font-semibold">Delete this model</h2>
        <p className="text-sm text-muted">Only possible once no machines use it.</p>
        <DeleteForm
          action={deleteModel.bind(null, model.id)}
          label="Delete model"
          confirmMessage={`Delete ${label}? This can't be undone.`}
        />
      </Card>
    </div>
  );
}
