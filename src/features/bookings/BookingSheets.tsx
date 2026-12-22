import { lazy, Suspense, useEffect } from "react";
import { loadChunk } from "@/lib/staleChunks";
import { useSheet } from "./sheets";

// Sheets download on first use; the app shell doesn't wait for them.
const loadForm = () => loadChunk(() => import("./BookingForm"));
const loadDetails = () => loadChunk(() => import("./BookingDetails"));
const BookingForm = lazy(() => loadForm().then((m) => ({ default: m.BookingForm })));
const BookingDetails = lazy(() => loadDetails().then((m) => ({ default: m.BookingDetails })));
const DaySheet = lazy(() =>
  loadChunk(() => import("@/features/schedule/DaySheet")).then((m) => ({ default: m.DaySheet })),
);

// Booking is the main action: load its sheets a few seconds after start, while their files
// surely match this version. A release later on can't break a sheet that is already loaded.
const WARM_UP_MS = 3000;

/** Renders whichever booking sheet the URL asks for. Mounted once in the app shell. */
export function BookingSheets() {
  const { sheet } = useSheet();

  useEffect(() => {
    const id = setTimeout(() => {
      loadForm().catch(() => {});
      loadDetails().catch(() => {});
    }, WARM_UP_MS);
    return () => clearTimeout(id);
  }, []);

  if (!sheet) return null;
  return (
    <Suspense fallback={null}>
      {sheet.kind === "book" ? <BookingForm key="new" prefill={sheet} /> : null}
      {sheet.kind === "edit" ? <BookingForm key={sheet.id} editId={sheet.id} /> : null}
      {sheet.kind === "booking" ? <BookingDetails key={sheet.id} id={sheet.id} /> : null}
      {sheet.kind === "day" ? <DaySheet key={sheet.day} day={sheet.day} /> : null}
    </Suspense>
  );
}
