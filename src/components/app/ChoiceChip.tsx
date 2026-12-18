import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

/** A pill that can be selected (filters, day pickers). */
export function ChoiceChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "tap flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-body-medium outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-border-focus-ring",
        active
          ? "border-accent-500 bg-pill-tab-blue-selected-background text-text-accent"
          : "border-border-button-default bg-background-primary-default text-text-secondary hover:border-border-button-hover",
        "has-[span[role=img]]:ps-1",
      )}
    >
      {children}
    </button>
  );
}
