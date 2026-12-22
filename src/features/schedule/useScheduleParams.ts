import { useSearchParams } from "react-router";
import { format, isValid, parseISO, startOfDay } from "date-fns";
import type { By } from "./lanes";

export type View = "day" | "week" | "month" | "list";
const VIEWS: readonly View[] = ["day", "week", "month", "list"];

/**
 * Schedule's view, date, person filter, rows (`by=person`) and List's `when=past` live in the URL (`/schedule?view=list&person=…`),
 * so links can open a view and reloading or coming back keeps it. Booking sheets add
 * their own params next to these.
 */
export function useScheduleParams() {
  const [params, setParams] = useSearchParams();
  const rawView = params.get("view");
  // List first: the page is for looking ahead (Now already shows today's timeline).
  const view: View = VIEWS.includes(rawView as View) ? (rawView as View) : "list";
  const parsed = params.get("date") ? parseISO(params.get("date")!) : null;
  const anchor = parsed && isValid(parsed) ? startOfDay(parsed) : startOfDay(new Date());
  const person = params.get("person");
  const by: By = params.get("by") === "person" ? "person" : "car";
  // List only: finished bookings instead of upcoming ones (`when=past`).
  const past = params.get("when") === "past";

  const update = (patch: { view?: View; anchor?: Date; person?: string | null; by?: By; past?: boolean }) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (patch.view) {
          if (patch.view === "list") next.delete("view");
          else next.set("view", patch.view);
        }
        if (patch.anchor) {
          const today = startOfDay(new Date()).getTime() === startOfDay(patch.anchor).getTime();
          if (today) next.delete("date");
          else next.set("date", format(patch.anchor, "yyyy-MM-dd"));
        }
        if (patch.by) {
          if (patch.by === "person") next.set("by", "person");
          else next.delete("by");
        }
        if (patch.past !== undefined) {
          if (patch.past) next.set("when", "past");
          else next.delete("when");
        }
        if (patch.person !== undefined) {
          if (patch.person) next.set("person", patch.person);
          else next.delete("person");
        }
        return next;
      },
      { replace: true },
    );

  return { view, anchor, person, by, past, update };
}
