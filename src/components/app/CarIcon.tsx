import { RiCarFill } from "@remixicon/react";
import { colorClasses } from "@/lib/colors";
import { cx } from "@/utils/cx";

export function CarIcon({ color, size = "md" }: { color: number; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center text-text-white",
        colorClasses(color).solid,
        size === "md" ? "size-10 rounded-xl" : "size-7 rounded-lg",
      )}
    >
      <RiCarFill className={size === "md" ? "size-5" : "size-4"} />
    </span>
  );
}
