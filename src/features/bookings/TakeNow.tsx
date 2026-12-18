import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Time } from "@internationalized/date";
import { RiErrorWarningLine } from "@remixicon/react";
import { addDays, startOfDay } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { DrawerBody, DrawerFooter, DrawerHeader } from "@/components/base/drawer/drawer";
import { Input } from "@/components/base/input/input";
import { TimeField } from "@/components/base/time-field/time-field";
import { toast } from "@/components/base/toast/toast";
import { useLang } from "@/i18n/useLang";
import { HOUR, ceilToStep, combine, formatTime, toCalendarDate, toTime } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/people/CurrentUser";
import { useProfileMap } from "@/features/people/queries";
import { nextBookingAfter, startOf } from "./availability";
import { Sheet } from "./Sheet";
import { useBookingsInRange, useCreateBooking } from "./queries";
import { useSheet } from "./sheets";

type Choice = "1h" | "2h" | "4h" | "tonight" | "custom";

/** Quick "take this car from now until …" sheet. */
export function TakeNow({ carId }: { carId: string }) {
  const { t } = useTranslation();
  const { locale } = useLang();
  const me = useMe();
  const now = useNow(15_000);
  const people = useProfileMap();
  const { close } = useSheet();
  const create = useCreateBooking();
  const car = useCars().data?.find((c) => c.id === carId);

  const today = startOfDay(now);
  const { data: bookings = [] } = useBookingsInRange(today, addDays(today, 3));

  const [choice, setChoice] = useState<Choice>("2h");
  const [customTime, setCustomTime] = useState<Time>(() => toTime(ceilToStep(new Date(Date.now() + 3 * HOUR))));
  const [note, setNote] = useState("");

  const tonight = combine(toCalendarDate(now), new Time(22, 0));
  const choices: { id: Choice; label: string; hidden?: boolean }[] = [
    { id: "1h", label: t("take.h1") },
    { id: "2h", label: t("take.h2") },
    { id: "4h", label: t("take.h4") },
    { id: "tonight", label: t("take.tonight"), hidden: tonight.getTime() - now.getTime() < HOUR },
    { id: "custom", label: t("take.custom") },
  ];

  let end: Date;
  if (choice === "custom") {
    end = combine(toCalendarDate(now), customTime);
    if (end <= now) end = addDays(end, 1); // "07:00" late at night means tomorrow morning
  } else if (choice === "tonight") {
    end = tonight;
  } else {
    end = ceilToStep(new Date(now.getTime() + { "1h": 1, "2h": 2, "4h": 4 }[choice] * HOUR));
  }

  const next = nextBookingAfter(carId, now, bookings);
  const clash = next && startOf(next) < end ? next : undefined;

  const take = () =>
    create.mutate(
      { car_id: carId, user_id: me.id, start_at: new Date().toISOString(), end_at: end.toISOString(), note: note.trim() || null },
      {
        onSuccess: () => {
          toast.success(t("now.taken"));
          close();
        },
      },
    );

  if (!car) return null;

  return (
    <Sheet label={t("take.title", { car: car.name })}>
      <DrawerHeader title={t("take.title", { car: car.name })} closeLabel={t("common.close")} />
      <DrawerBody className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-body-medium text-text-primary">{t("take.howLong")}</span>
          <div className="grid grid-cols-3 gap-2">
            {choices
              .filter((c) => !c.hidden)
              .map((c) => (
                <Button
                  key={c.id}
                  size="small"
                  variant={choice === c.id ? "ghost" : "secondary"}
                  aria-pressed={choice === c.id}
                  onClick={() => setChoice(c.id)}
                >
                  {c.label}
                </Button>
              ))}
          </div>
        </div>

        {choice === "custom" ? (
          <TimeField label={t("take.endTime")} value={customTime} onChange={(v) => v && setCustomTime(v)} hourCycle={24} />
        ) : null}

        <p className="text-body-regular text-text-secondary">
          {t("take.endTime")}: <bdi dir="ltr" className="text-body-medium text-text-primary tabular-nums">{formatTime(end, locale)}</bdi>
        </p>

        {clash ? (
          <div role="alert" className="flex flex-col gap-2 rounded-2xl bg-status-yellow-background p-3 text-status-yellow-text">
            <p className="flex items-center gap-2 text-body-medium">
              <RiErrorWarningLine className="size-5 shrink-0" aria-hidden />
              {t("take.conflict", {
                name: clash.user_id === me.id ? t("common.you") : (people.get(clash.user_id)?.name ?? "?"),
                time: formatTime(startOf(clash), locale),
              })}
            </p>
            {startOf(clash) > now ? (
              <Button
                size="small"
                variant="secondary"
                className="self-start"
                onClick={() => {
                  setChoice("custom");
                  setCustomTime(toTime(startOf(clash)));
                }}
              >
                {t("take.useTime", { time: formatTime(startOf(clash), locale) })}
              </Button>
            ) : null}
          </div>
        ) : null}

        <Input label={t("common.note")} placeholder={t("common.notePlaceholder")} value={note} onChange={setNote} maxLength={200} />
      </DrawerBody>
      <DrawerFooter>
        <Button variant="secondary" onClick={close}>
          {t("common.cancel")}
        </Button>
        <Button onClick={take} disabled={!!clash || create.isPending}>
          {t("take.confirm")}
        </Button>
      </DrawerFooter>
    </Sheet>
  );
}
