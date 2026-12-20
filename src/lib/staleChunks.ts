// After a deploy, an open (or cached PWA) copy of the app still asks for the
// old page files (assets/SchedulePage-<old hash>.js), which no longer exist.
// Vite fires `vite:preloadError` when such a lazy import fails: reload once to
// pick up the new version. The timestamp stops a reload loop if the failure is
// something else (offline, a real 404). See docs/DEPLOY.md, "Stale page files".
const KEY = "car-split:stale-chunk-reload";
const LOOP_GUARD_MS = 10_000;

export function reloadOnStaleChunk() {
  window.addEventListener("vite:preloadError", () => {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < LOOP_GUARD_MS) return;
    sessionStorage.setItem(KEY, String(Date.now()));
    window.location.reload();
  });
}
