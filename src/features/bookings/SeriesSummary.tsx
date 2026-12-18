import { useTranslation } from "react-i18next";
import { useLang } from "@/i18n/useLang";
import type { Series } from "@/lib/supabase";
import { formatShortDate } from "@/lib/time";
import { weekdayRuns } from "./series";

/** Parts of "Sun–Thu, 07:30–17:00, until Tue 31 Mar". */
export function useSeriesSummary() {
  const { t } = useTranslation();
  const { locale } = useLang();
  const day = (d: number) => t(`weekday.${d}` as "weekday.0");
  return (series: Series) => {
    const days = weekdayRuns(series.weekdays)
      .flatMap(([a, b]) => (b - a >= 2 ? [`${day(a)}–${day(b)}`] : a === b ? [day(a)] : [day(a), day(b)]))
      .join(", ");
    const hours = `${series.start_time.slice(0, 5)}–${series.end_time.slice(0, 5)}`;
    const until = t("my.until", { date: formatShortDate(new Date(`${series.ends_on}T00:00`), locale) });
    return { days, hours, until };
  };
}
