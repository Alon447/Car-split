import { BookingDetails } from "./BookingDetails";
import { BookingForm } from "./BookingForm";
import { TakeNow } from "./TakeNow";
import { useSheet } from "./sheets";

/** Renders whichever booking sheet the URL asks for. Mounted once in the app shell. */
export function BookingSheets() {
  const { sheet } = useSheet();
  if (!sheet) return null;
  switch (sheet.kind) {
    case "take":
      return <TakeNow key={sheet.car} carId={sheet.car} />;
    case "book":
      return <BookingForm key="new" prefill={sheet} />;
    case "edit":
      return <BookingForm key={sheet.id} editId={sheet.id} />;
    case "booking":
      return <BookingDetails key={sheet.id} id={sheet.id} />;
  }
}
