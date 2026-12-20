import { useTranslation } from "react-i18next";
import { useLang } from "@/i18n/useLang";
import { formatRange, formatTimeRange, toTime } from "@/lib/time";
import { endsNextDay } from "../series";
import type { FormValues } from "./useBookingForm";

interface SummaryLineProps {
  values: FormValues;
  start: Date;
  end: Date;
  now: Date;
  repeat: boolean;
  days: number;
  carName?: string;
  /** Set when an admin books for someone else. */
  forName?: string;
}

/**
 * What you're about to book, in one line, right above the button:
 * "Kia Picanto, Tomorrow 09:00–13:00" or "Kia Picanto, Sun Mon Tue 07:30–17:00, 12 days".
 */
export function SummaryLine({ values, start, end, now, repeat, days, carName, forName }: SummaryLineProps) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  let when: string;
  if (repeat) {
    const weekdays = values.weekdays.map((d) => t(`weekday.${d}` as "weekday.0")).join(" ");
    const nextDay = endsNextDay(values.startTime, toTime(end)) ? ` (${t("common.nextDay")})` : "";
    when = `${weekdays} ${formatTimeRange(start, end, locale)}${nextDay}, ${t("book.occurrences", { count: days })}`;
  } else {
    when = formatRange(values.mode === "now" ? now : start, end, locale, dayLabels, now);
  }
  return (
    <p className="text-body-medium text-text-primary" aria-live="polite">
      {forName ? `${t("book.summaryFor", { name: forName })}: ` : ""}
      {carName ? `${carName}, ` : ""}
      {when}
    </p>
  );
}
