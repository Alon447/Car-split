import { useSearchParams } from "react-router";

/**
 * Booking sheets open on top of the current page and live in the URL
 * (?sheet=book&car=…), so the phone's Back button closes them.
 */
export type Sheet =
  | { kind: "book"; car?: string; start?: string; end?: string }
  | { kind: "edit"; id: string }
  | { kind: "booking"; id: string }
  /** One day's bookings (Schedule → Month), `day` as yyyy-MM-dd. */
  | { kind: "day"; day: string };

const PARAMS = ["sheet", "id", "car", "start", "end", "day"] as const;

export function useSheet() {
  const [params, setParams] = useSearchParams();

  const kind = params.get("sheet");
  const get = (key: string) => params.get(key) ?? undefined;
  let sheet: Sheet | null = null;
  if (kind === "book") sheet = { kind, car: get("car"), start: get("start"), end: get("end") };
  else if ((kind === "edit" || kind === "booking") && get("id")) sheet = { kind, id: get("id")! };
  else if (kind === "day" && /^\d{4}-\d{2}-\d{2}$/.test(get("day") ?? "")) sheet = { kind, day: get("day")! };

  const open = (next: Sheet) =>
    setParams((prev) => {
      const out = new URLSearchParams(prev);
      PARAMS.forEach((p) => out.delete(p));
      out.set("sheet", next.kind);
      for (const [key, value] of Object.entries(next)) if (key !== "kind" && value) out.set(key, value);
      return out;
    });

  const close = () =>
    setParams(
      (prev) => {
        const out = new URLSearchParams(prev);
        PARAMS.forEach((p) => out.delete(p));
        return out;
      },
      { replace: true },
    );

  return { sheet, open, close };
}
