import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { hasAnyUser } from "@/lib/users";
import { SetupForm } from "./setup-form";

export const metadata: Metadata = { title: "First-time setup" };

export default async function SetupPage() {
  // Check the database on every visit, never at build time.
  await connection();
  // Setup only runs once: as soon as any account exists, this page is closed.
  if (await hasAnyUser()) redirect("/login");

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Welcome! Create the admin account</h1>
        <p className="text-sm text-muted">
          This is the first account, so it gets full admin rights. You&apos;ll create everyone
          else&apos;s accounts from inside the app.
        </p>
      </div>
      <SetupForm />
    </div>
  );
}
