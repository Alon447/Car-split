import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

interface PageProps {
  /**
   * `wide` for overviews that use the space (Now, Schedule); `narrow` for lists and
   * forms, which stay at a readable width (guidelines.md → Layout).
   */
  width?: "wide" | "narrow";
  children: ReactNode;
}

/**
 * Every page's frame: one centered column, the same on every page and window size,
 * so the header and the content always line up. Put the PageHeader inside it.
 */
export function Page({ width = "narrow", children }: PageProps) {
  return (
    <div className={cx("mx-auto flex w-full min-w-0 flex-col", width === "wide" ? "max-w-6xl" : "max-w-3xl")}>
      {children}
    </div>
  );
}
