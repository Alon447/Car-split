import { RiCarLine } from "@remixicon/react";
import { cx } from "@/utils/cx";

/** Neutral car mark. Cars are told apart by name; color is reserved for people and status. */
export function CarIcon({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center bg-background-tertiary-default text-foreground-icon-secondary",
        size === "md" ? "size-10 rounded-xl" : "size-7 rounded-lg",
      )}
    >
      <RiCarLine className={size === "md" ? "size-5" : "size-4"} />
    </span>
  );
}
