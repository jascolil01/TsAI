import type { Metadata } from "next";
import { Card, DetailList, PageHeader } from "@/components/ui";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/roles";
import { requireUser } from "@/lib/session";
import { PasswordForm, ProfileForm } from "./account-forms";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const me = await requireUser();
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="Your account" />
      <Card>
        <DetailList
          items={[
            { label: "Email", value: me.email },
            {
              label: "Role",
              value: (
                <>
                  {ROLE_LABELS[me.role]}
                  <span className="block text-sm font-normal text-muted">{ROLE_DESCRIPTIONS[me.role]}</span>
                </>
              ),
            },
          ]}
        />
      </Card>
      <Card>
        <h2 className="mb-4 font-semibold">Profile</h2>
        <ProfileForm name={me.name} language={me.language} />
      </Card>
      <Card>
        <h2 className="mb-4 font-semibold">Change password</h2>
        <PasswordForm />
      </Card>
    </div>
  );
}
