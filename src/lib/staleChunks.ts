// After a deploy, an open (or cached PWA) copy of the app still asks for the
// old page files (assets/BookingForm-<old hash>.js), which no longer exist.
// When such a lazy import fails we reload once to pick up the new version, and
// keep the import pending until the reload happens, so the error screen never
// flashes. The timestamp stops a reload loop when the failure is something else
// (offline, a real 404): then the error reaches the route's error screen
// (`AppError`), which offers a reload. See docs/DEPLOY.md, "Stale page files".
const KEY = "car-split:stale-chunk-reload";
const LOOP_GUARD_MS = 10_000;

let reloading = false;
const never = new Promise<never>(() => {});

/** Chrome, Safari and Firefox word a failed module load differently; Vite adds its own for CSS. */
export function isChunkLoadError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /dynamically imported module|Importing a module script failed|Unable to preload CSS|not a valid JavaScript MIME type/i.test(
    message,
  );
}

/** Reloads the page unless it already reloaded for this a moment ago. True if a reload is on its way. */
function reloadOnce() {
  if (reloading) return true;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < LOOP_GUARD_MS) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false; // no storage: can't guard against a loop, so let the error screen offer the reload
  }
  reloading = true;
  window.location.reload();
  return true;
}

/** Called once from main.tsx. Vite fires `vite:preloadError` for every failed lazy file. */
export function reloadOnStaleChunk() {
  window.addEventListener("vite:preloadError", (event) => {
    // preventDefault stops Vite from throwing; `loadChunk` then keeps the import waiting.
    if (reloadOnce()) event.preventDefault();
  });
}

/**
 * Wrap every lazy `import()` with this: `loadChunk(() => import("./Page"))`.
 * While a reload is on its way the promise never settles (the Suspense fallback
 * stays up), instead of rejecting into an error screen.
 */
export function loadChunk<T>(load: () => Promise<T>): Promise<T> {
  return load().then(
    (module) => (reloading ? never : module),
    (error: unknown) => (reloading || (isChunkLoadError(error) && reloadOnce()) ? never : Promise.reject(error)),
  );
}
