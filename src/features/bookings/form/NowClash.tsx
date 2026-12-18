import { useTranslation } from "react-i18next";
import { RiErrorWarningLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { useLang } from "@/i18n/useLang";
import type { Booking, Profile } from "@/lib/supabase";
import { formatTime, toCalendarDate, toTime } from "@/lib/time";
import { nextBookingAfter, startOf } from "../availability";
import type { FormValues } from "./useBookingForm";

interface NowClashProps {
  values: FormValues;
  set: (patch: Partial<FormValues>) => void;
  end: Date;
  now: Date;
  bookings: Booking[];
  people: Map<string, Profile>;
  meId: string;
}

/** Taking a car now: warns when someone needs it back sooner, with a one-tap fix. */
export function NowClash({ values, set, end, now, bookings, people, meId }: NowClashProps) {
  const { t } = useTranslation();
  const { locale } = useLang();
  const next = values.carId ? nextBookingAfter(values.carId, now, bookings) : undefined;
  const clash = next && startOf(next) < end ? next : undefined;
  if (!clash) return null;

  return (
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
        onClick={() => set({ length: "custom", endDay: toCalendarDate(startOf(clash)), endTime: toTime(startOf(clash)) })}
      >
        {t("take.useTime", { time: formatTime(startOf(clash), locale) })}
      </Button>
    </div>
  );
}
