import { useTranslation } from "react-i18next";
import { RiErrorWarningLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { useLang } from "@/i18n/useLang";
import type { Booking, Profile } from "@/lib/supabase";
import { ceilToStep, formatRange, formatTime, toCalendarDate, toTime } from "@/lib/time";
import { nextBookingAfter, startOf } from "../availability";
import { LengthPicker } from "./pickers";
import type { FormValues } from "./useBookingForm";
import { Summary } from "./WhenFields";

interface NowFieldsProps {
  values: FormValues;
  set: (patch: Partial<FormValues>) => void;
  end: Date;
  now: Date;
  bookings: Booking[];
  people: Map<string, Profile>;
  meId: string;
}

/** "Start now": just how long (the same picker as Later). Warns when the car is needed back sooner. */
export function NowFields({ values, set, end, now, bookings, people, meId }: NowFieldsProps) {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  const next = values.carId ? nextBookingAfter(values.carId, now, bookings) : undefined;
  const clash = next && startOf(next) < end ? next : undefined;

  return (
    <div className="flex flex-col gap-4">
      <LengthPicker values={values} set={set} from={ceilToStep(now)} end={end} multiDay now={now} />
      <Summary>{formatRange(now, end, locale, dayLabels, now)}</Summary>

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
            onClick={() => set({ length: "custom", endDay: toCalendarDate(startOf(clash)), endTime: toTime(startOf(clash)) })}
          >
            {t("take.useTime", { time: formatTime(startOf(clash), locale) })}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
