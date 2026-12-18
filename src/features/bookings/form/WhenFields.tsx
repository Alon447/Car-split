import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLang } from "@/i18n/useLang";
import { formatRange } from "@/lib/time";
import { DayChips, LengthPicker, TimeChips } from "./pickers";
import type { FormValues } from "./useBookingForm";

type Set = (patch: Partial<FormValues>) => void;

/** "Later", one-off: day → start time → how long, with a one-line summary. */
export function WhenFields({ values, set, start, end, now }: { values: FormValues; set: Set; start: Date; end: Date; now: Date }) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  return (
    <div className="flex flex-col gap-4">
      <DayChips label={t("book.day")} value={values.startDay} onChange={(startDay) => set({ startDay })} now={now} />
      <TimeChips label={t("book.startTime")} day={values.startDay} value={values.startTime} onChange={(startTime) => set({ startTime })} after={now} />
      <LengthPicker values={values} set={set} from={start} end={end} multiDay now={now} />
      <Summary>{formatRange(start, end, locale, dayLabels, now)}</Summary>
    </div>
  );
}

/** The resulting time range in one line, so you see what you book before you book it. */
export function Summary({ children }: { children: ReactNode }) {
  return <p className="text-headline-medium text-text-primary">{children}</p>;
}
