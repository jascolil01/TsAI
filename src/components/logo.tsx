import { cx } from "./ui";

export function WrenchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
    </svg>
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const lg = size === "lg";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cx(
          "inline-flex items-center justify-center rounded-xl bg-accent text-accent-fg",
          lg ? "h-12 w-12" : "h-9 w-9",
        )}
      >
        <WrenchIcon className={lg ? "h-7 w-7" : "h-5 w-5"} />
      </span>
      <span className="leading-tight">
        <span className={cx("block font-semibold tracking-tight", lg ? "text-2xl" : "text-lg")}>TsAI</span>
        {lg ? <span className="block text-sm text-muted">Machine troubleshooting</span> : null}
      </span>
    </span>
  );
}
