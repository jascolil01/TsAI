import type { ReactNode } from "react";
import { AppHeader } from "@/components/app-header";
import { InstallHint } from "@/components/install-hint";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] print:max-w-none print:p-0">
        <InstallHint />
        {children}
      </main>
    </>
  );
}
