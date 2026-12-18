import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

interface SectionProps {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  /** Render children directly on the page instead of inside a card. */
  bare?: boolean;
  className?: string;
}

export function Section({ title, action, children, bare, className }: SectionProps) {
  return (
    <section className={cx("flex flex-col gap-2", className)}>
      {title || action ? (
        <div className="flex min-h-8 items-center justify-between gap-2 px-1">
          <h2 className="text-body-medium text-text-secondary">{title}</h2>
          {action}
        </div>
      ) : null}
      {bare ? children : <Card>{children}</Card>}
    </section>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("rounded-3xl border border-border-button-default bg-background-primary-default p-4 shadow-card", className)}>
      {children}
    </div>
  );
}
