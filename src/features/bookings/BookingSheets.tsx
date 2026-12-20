import { lazy, Suspense } from "react";
import { useSheet } from "./sheets";

// Sheets download on first use; the app shell doesn't wait for them.
const BookingForm = lazy(() => import("./BookingForm").then((m) => ({ default: m.BookingForm })));
const BookingDetails = lazy(() => import("./BookingDetails").then((m) => ({ default: m.BookingDetails })));
const DaySheet = lazy(() => import("@/features/schedule/DaySheet").then((m) => ({ default: m.DaySheet })));

/** Renders whichever booking sheet the URL asks for. Mounted once in the app shell. */
export function BookingSheets() {
  const { sheet } = useSheet();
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
