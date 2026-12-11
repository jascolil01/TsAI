import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, PageHeader } from "@/components/ui";
import { ROLE_LABELS, toRole } from "@/lib/roles";
import { requirePermission } from "@/lib/session";
import { listUsers } from "@/lib/users";
import { createUser } from "./actions";
import { CreateUserForm } from "./user-forms";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage() {
  const me = await requirePermission("users:manage");
  const users = await listUsers();

  return (
    <div className="space-y-6">
      <PageHeader title="Users" description="Everyone who can sign in to TsAI." />

      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {users.map((u) => {
          const role = toRole(u.role);
          return (
            <li key={u.id}>
              <Link href={`/manage/users/${u.id}`} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-subtle">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {u.name}
                    {u.id === me.id ? <span className="text-muted"> (you)</span> : null}
                  </span>
                  <span className="block truncate text-sm text-muted">{u.email}</span>
                </span>
                {u.banned ? <Badge tone="danger">Deactivated</Badge> : null}
                <Badge tone={role === "technician" ? "neutral" : "accent"}>{ROLE_LABELS[role]}</Badge>
                <span aria-hidden="true" className="text-muted">
                  ›
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <Card>
        <h2 className="mb-1 font-semibold">Add a person</h2>
        <p className="mb-4 text-sm text-muted">
          They sign in with this email and the temporary password, then change it under their account.
        </p>
        <CreateUserForm action={createUser} />
      </Card>
    </div>
  );
}
