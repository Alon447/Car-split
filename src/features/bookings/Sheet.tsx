import type { ReactNode } from "react";
import { Drawer } from "@/components/base/drawer/drawer";
import { useIsDesktop } from "@/lib/useMediaQuery";
import { useSheet } from "./sheets";

/** Bottom sheet on phones, side panel on desktop. Closing it clears the URL. */
export function Sheet({ label, children }: { label: string; children: ReactNode }) {
  const { close } = useSheet();
  const desktop = useIsDesktop();
  return (
    <Drawer
      isOpen
      onOpenChange={(open) => !open && close()}
      placement={desktop ? "end" : "bottom"}
      size="md"
      aria-label={label}
    >
      {children}
    </Drawer>
  );
}
