import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

/** Wider than a phone (Tailwind `md`, 768px): side navigation, sheets open as a side panel. */
export const useIsDesktop = () => useMediaQuery("(min-width: 768px)");
