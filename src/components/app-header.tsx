import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import { can, ROLE_LABELS } from "@/lib/roles";
import type { CurrentUser } from "@/lib/session";
import { Logo } from "./logo";
import { NavLink } from "./nav-link";

export function AppHeader({ user }: { user: CurrentUser }) {
  const items = [
    { href: "/", label: "Machines", show: true, exact: true },
    { href: "/scan", label: "Scan QR", show: true },
    { href: "/labels", label: "Labels", show: can(user.role, "labels:print") },
    { href: "/manage/sites", label: "Sites", show: can(user.role, "sites:manage") },
    { href: "/manage/models", label: "Models", show: can(user.role, "models:manage") },
    { href: "/manage/users", label: "Users", show: can(user.role, "users:manage") },
  ].filter((i) => i.show);

  return (
    <header
      className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur print:hidden"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
        <Link href="/" aria-label="TsAI home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 overflow-x-auto md:flex">
          {items.map((i) => (
            <NavLink key={i.href} href={i.href} exact={i.exact}>
              {i.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link
            href="/account"
            className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-subtle"
            title="Your account"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-subtle font-semibold"
            >
              {user.name.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <span className="hidden text-left leading-tight sm:block">
              <span className="block max-w-40 truncate font-medium">{user.name}</span>
              <span className="block text-xs text-muted">{ROLE_LABELS[user.role]}</span>
            </span>
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="min-h-11 rounded-lg px-3 text-sm text-muted hover:bg-subtle hover:text-fg"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
      {/* Phones and narrow iPad split-screen: nav on its own scrollable row. */}
      <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden">
        {items.map((i) => (
          <NavLink key={i.href} href={i.href} exact={i.exact}>
            {i.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
