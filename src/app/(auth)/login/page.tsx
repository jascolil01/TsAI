import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/paths";
import { getCurrentUser } from "@/lib/session";
import { hasAnyUser } from "@/lib/users";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  const nextPath = safeNextPath(typeof next === "string" ? next : undefined);

  if (await getCurrentUser()) redirect(nextPath);
  if (!(await hasAnyUser())) redirect("/setup");

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Sign in</h1>
        <p className="text-sm text-muted">Use the email and password your admin gave you.</p>
      </div>
      <LoginForm next={nextPath} />
    </div>
  );
}
