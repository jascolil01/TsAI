import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, ButtonLink, Card, DetailList, Notice, PageHeader } from "@/components/ui";
import { languageLabel } from "@/lib/languages";
import { ROLE_LABELS, toRole } from "@/lib/roles";
import { requirePermission } from "@/lib/session";
import { getUserById } from "@/lib/users";
import { changeRole, resetPassword, setActive } from "../actions";
import { ActiveForm, ChangeRoleForm, ResetPasswordForm } from "../user-forms";

export const metadata: Metadata = { title: "User" };

export default async function UserPage({ params }: PageProps<"/manage/users/[id]">) {
  const me = await requirePermission("users:manage");
  const { id } = await params;
  const target = await getUserById(id);
  if (!target) notFound();
  const role = toRole(target.role);
  const active = !target.banned;

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        back={{ href: "/manage/users", label: "Users" }}
        title={target.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            {target.email}
            <Badge tone={role === "technician" ? "neutral" : "accent"}>{ROLE_LABELS[role]}</Badge>
            {active ? null : <Badge tone="danger">Deactivated</Badge>}
          </span>
        }
      />

      <Card>
        <DetailList
          items={[
            { label: "Answer language", value: languageLabel(target.language) },
            { label: "Account created", value: target.createdAt.toLocaleDateString("en-US", { dateStyle: "medium" }) },
          ]}
        />
      </Card>

      {target.id === me.id ? (
        <Notice>
          This is your account. Change your name, language or password under{" "}
          <ButtonLink href="/account" variant="ghost" className="min-h-0 px-1 underline">
            Your account
          </ButtonLink>
          .
        </Notice>
      ) : (
        <>
          <Card>
            <h2 className="mb-4 font-semibold">Role</h2>
            <ChangeRoleForm action={changeRole.bind(null, target.id)} current={role} />
          </Card>
          <Card>
            <h2 className="mb-1 font-semibold">Reset password</h2>
            <p className="mb-4 text-sm text-muted">
              For when someone forgets theirs. They&apos;re signed out on every device.
            </p>
            <ResetPasswordForm action={resetPassword.bind(null, target.id)} />
          </Card>
          <Card className={active ? "border-danger/30" : undefined}>
            <h2 className="mb-1 font-semibold">{active ? "Deactivate account" : "Account deactivated"}</h2>
            <p className="mb-4 text-sm text-muted">
              {active
                ? "For people who leave or no longer need access. Their history stays; they just can't sign in."
                : "This person can't sign in. Reactivate to restore access with their existing password."}
            </p>
            <ActiveForm action={setActive.bind(null, target.id, !active)} active={active} name={target.name} />
          </Card>
        </>
      )}
    </div>
  );
}
