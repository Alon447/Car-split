import { lazy, type ReactNode } from "react";
import type { ToastOptions } from "@/components/base/toast/toast";
import { loadChunk } from "./staleChunks";

/**
 * Same calls as BoardUI's toast, but its code (and the animation library it
 * uses) downloads only when the first toast is shown, not with the app.
 */
const load = () => loadChunk(() => import("@/components/base/toast/toast"));

type Options = Omit<ToastOptions, "status">;

export const toast = {
  success: (title: ReactNode, options?: Options) => void load().then((m) => m.toast.success(title, options)),
  error: (title: ReactNode, options?: Options) => void load().then((m) => m.toast.error(title, options)),
};

export const LazyToaster = lazy(() => load().then((m) => ({ default: m.Toaster })));
