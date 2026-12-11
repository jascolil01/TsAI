import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-semibold">Not found</h1>
        <p className="text-muted">That page or machine doesn&apos;t exist. It may have been deleted.</p>
        <ButtonLink href="/">Go to machines</ButtonLink>
      </div>
    </main>
  );
}
