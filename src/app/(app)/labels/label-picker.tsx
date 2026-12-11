"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui";

/** Wraps the machine checkboxes and adds "select all" plus a live count. */
export function LabelPicker({ total, children }: { total: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(0);

  const boxes = () =>
    Array.from(ref.current?.querySelectorAll<HTMLInputElement>('input[name="ids"]') ?? []);

  function setAll(checked: boolean) {
    for (const box of boxes()) box.checked = checked;
    setSelected(checked ? total : 0);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="secondary" onClick={() => setAll(true)}>
          Select all
        </Button>
        <Button type="button" variant="ghost" onClick={() => setAll(false)}>
          Clear
        </Button>
        <span className="text-sm text-muted" aria-live="polite">
          {selected} of {total} selected
        </span>
      </div>
      <div ref={ref} onChange={() => setSelected(boxes().filter((b) => b.checked).length)}>
        {children}
      </div>
    </div>
  );
}
