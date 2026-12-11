"use client";

import { Button } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="max-w-md space-y-4 text-center">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-muted">
          Check your connection and try again. If it keeps happening, tell your TsAI admin what you were doing.
        </p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
