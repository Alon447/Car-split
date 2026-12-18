import { useTranslation } from "react-i18next";
import { Time } from "@internationalized/date";
import { RiErrorWarningLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { TimeInput } from "@/components/app/TimeInput";
import { useLang } from "@/i18n/useLang";
import type { Booking, Profile } from "@/lib/supabase";
import { HOUR, combine, formatTime, toCalendarDate, toTime } from "@/lib/time";
import { nextBookingAfter, startOf } from "../availability";
import type { Duration, FormValues } from "./useBookingForm";

interface NowFieldsProps {
  values: FormValues;
  set: (patch: Partial<FormValues>) => void;
  end: Date;
  now: Date;
  bookings: Booking[];
  people: Map<string, Profile>;
  meId: string;
}

/** "Start now": just pick how long. Warns when the chosen car is needed back sooner. */
export function NowFields({ values, set, end, now, bookings, people, meId }: NowFieldsProps) {
  const { t } = useTranslation();
  const { locale } = useLang();

  const tonightSoon = combine(toCalendarDate(now), new Time(22, 0)).getTime() - now.getTime() < HOUR;
  const choices: { id: Duration; label: string }[] = [
    { id: "1h", label: t("take.h1") },
    { id: "2h", label: t("take.h2") },
    { id: "4h", label: t("take.h4") },
    ...(tonightSoon ? [] : [{ id: "tonight" as const, label: t("take.tonight") }]),
    { id: "custom", label: t("take.custom") },
  ];

  const next = values.carId ? nextBookingAfter(values.carId, now, bookings) : undefined;
  const clash = next && startOf(next) < end ? next : undefined;

  return (
    <div className="flex flex-col gap-3">
      <span className="text-body-medium text-text-primary">{t("take.howLong")}</span>
      <div className="grid grid-cols-3 gap-2">
        {choices.map((c) => (
          <Button
            key={c.id}
            size="small"
            className="tap"
            variant={values.duration === c.id ? "ghost" : "secondary"}
            aria-pressed={values.duration === c.id}
            onClick={() => set({ duration: c.id })}
          >
            {c.label}
          </Button>
        ))}
      </div>
      {values.duration === "custom" ? (
        <TimeInput aria-label={t("take.endTime")} value={values.returnBy} onChange={(returnBy) => set({ returnBy })} />
      ) : null}
      <p className="text-body-regular text-text-secondary">
        {t("take.returnBy", { time: formatTime(end, locale) })}
      </p>

      {clash ? (
        <div role="alert" className="flex flex-col gap-2 rounded-2xl bg-status-yellow-background p-3 text-status-yellow-text">
          <p className="flex items-center gap-2 text-body-medium">
            <RiErrorWarningLine className="size-5 shrink-0" aria-hidden />
            {t("take.conflict", {
              name: clash.user_id === meId ? t("common.you") : (people.get(clash.user_id)?.name ?? "?"),
              time: formatTime(startOf(clash), locale),
            })}
          </p>
          <Button
            size="small"
            variant="secondary"
            className="tap self-start"
            onClick={() => set({ duration: "custom", returnBy: toTime(startOf(clash)) })}
          >
            {t("take.useTime", { time: formatTime(startOf(clash), locale) })}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
