import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/base/buttons/button";
import { DrawerBody, DrawerFooter, DrawerHeader } from "@/components/base/drawer/drawer";
import { Spinner } from "@/components/base/spinner/spinner";
import { toast } from "@/lib/toast";
import { useLang } from "@/i18n/useLang";
import type { Booking } from "@/lib/supabase";
import { dateToSql, formatShortDate, timeToSql } from "@/lib/time";
import { useNow } from "@/lib/useNow";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/groups/CurrentGroup";
import { useProfiles } from "@/features/people/queries";
import { CarPicker, useCarOptions } from "./form/CarPicker";
import { NoteField } from "./form/NoteField";
import { NowClash } from "./form/NowClash";
import { PersonPicker } from "./form/PersonPicker";
import { SummaryLine } from "./form/SummaryLine";
import { initialValues, useBookingForm, type FormValues } from "./form/useBookingForm";
import { WhenFields } from "./form/WhenFields";
import { useBooking, useBookingsInRange, useCreateBooking, useCreateSeries, useTakeCar, useUpdateBooking } from "./queries";
import { Sheet } from "./Sheet";
import { useSheet, type Sheet as SheetState } from "./sheets";

type Prefill = Extract<SheetState, { kind: "book" }>;

/**
 * The one booking sheet. It starts "now" by default (one tap to take a car),
 * and "later" opens the date/time fields and weekly repeat.
 */
export function BookingForm({ prefill, editId }: { prefill?: Prefill; editId?: string }) {
  const { t } = useTranslation();
  const { data: booking, isLoading } = useBooking(editId);
  const title = editId ? t("book.editTitle") : t("book.newTitle");

  if (editId && (isLoading || !booking)) {
    return (
      <Sheet label={title}>
        <DrawerHeader title={title} closeLabel={t("common.close")} />
        <DrawerBody>{isLoading ? <Spinner /> : t("booking.notFound")}</DrawerBody>
      </Sheet>
    );
  }
  return <FormSheet title={title} editing={booking ?? undefined} initial={initialValues({ booking: booking ?? undefined, ...prefill })} />;
}

function FormSheet({ title, editing, initial }: { title: string; editing?: Booking; initial: FormValues }) {
  const { t } = useTranslation();
  const { locale } = useLang();
  const me = useMe();
  const now = useNow(15_000);
  const { data: members = [] } = useProfiles();
  const people = new Map(members.map((p) => [p.id, p]));
  // Who the booking is for: you, or (admins only) anyone in the group.
  const canBookForOthers = me.role === "admin" && members.length > 1;
  const [forId, setForId] = useState(editing?.user_id ?? me.id);
  const { close, open } = useSheet();
  const { data: cars = [] } = useCars();
  const { values, set, start, end, endTime, slots, repeat, error, range } = useBookingForm(initial, editing, now);
  const { data: bookings = [] } = useBookingsInRange(range[0], range[1]);

  const options = useCarOptions({
    cars,
    bookings,
    people,
    windows: repeat ? slots : [{ start, end }],
    repeat,
    ignoreId: editing?.id,
  });
  // The chosen car, or else the first one that's free, so "Book" works without an extra tap.
  // The summary above the button names the car, so the default is never hidden.
  const selected =
    options.find((o) => o.car.id === values.carId && !o.disabled)?.car.id ?? options.find((o) => !o.disabled)?.car.id ?? null;

  const create = useCreateBooking();
  const takeCar = useTakeCar();
  const update = useUpdateBooking();
  const createSeries = useCreateSeries();
  const pending = create.isPending || takeCar.isPending || update.isPending || createSeries.isPending;

  const submit = () => {
    if (error || !selected) return;
    const note = values.note.trim() || null;
    if (repeat) {
      createSeries.mutate(
        {
          car_id: selected,
          user_id: forId,
          weekdays: values.weekdays,
          start_time: timeToSql(values.startTime),
          end_time: timeToSql(endTime),
          starts_on: dateToSql(values.startDay),
          ends_on: dateToSql(values.untilDay),
          note: values.note,
          slots: slots.map((s) => ({ start_at: s.start.toISOString(), end_at: s.end.toISOString() })),
        },
        {
          onSuccess: (result) => {
            const days = result.skipped.map((iso) => formatShortDate(new Date(iso), locale)).join(", ");
            toast.success(t("book.seriesCreated", { created: result.created }), {
              description: result.skipped.length ? t("book.seriesSkipped", { count: result.skipped.length, days }) : undefined,
              duration: result.skipped.length ? 10_000 : undefined,
            });
            close();
          },
        },
      );
    } else if (editing) {
      update.mutate(
        { id: editing.id, car_id: selected, user_id: forId, start_at: start.toISOString(), end_at: end.toISOString(), note },
        { onSuccess: () => open({ kind: "booking", id: editing.id }) },
      );
    } else if (values.mode === "now") {
      // The database sets the start to its own "now", so a phone with a wrong clock can't shift it.
      takeCar.mutate(
        { car_id: selected, user_id: forId, end_at: end.toISOString(), note },
        {
          onSuccess: () => {
            toast.success(t("now.taken"));
            close();
          },
        },
      );
    } else {
      create.mutate(
        { car_id: selected, user_id: forId, start_at: start.toISOString(), end_at: end.toISOString(), note },
        {
          onSuccess: () => {
            toast.success(t("book.booked"));
            close();
          },
        },
      );
    }
  };

  return (
    <Sheet label={title}>
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <DrawerHeader title={title} closeLabel={t("common.close")} />
        {/* Top to bottom: when → which car → for whom (admins) → (optional) note. One main button at the bottom. */}
        <DrawerBody className="flex flex-col gap-5">
          <WhenFields values={values} set={set} start={start} end={end} now={now} editing={!!editing} />
          {values.mode === "now" ? (
            <NowClash values={values} set={set} end={end} now={now} bookings={bookings} people={people} meId={me.id} />
          ) : null}

          {error ? (
            <p role="alert" className="text-body-regular text-text-error-primary">
              {t(`book.${error}`)}
            </p>
          ) : (
            <CarPicker options={options} value={selected} onChange={(carId) => set({ carId })} />
          )}

          {canBookForOthers ? <PersonPicker people={members} meId={me.id} value={forId} onChange={setForId} /> : null}

          <NoteField value={values.note} onChange={(note) => set({ note })} />
        </DrawerBody>
        {/* No Cancel button: the sheet's close button, Escape and swiping down all cancel. */}
        <DrawerFooter className="flex-col items-stretch gap-2">
          {!error ? (
            <SummaryLine values={values} start={start} end={end} now={now} repeat={repeat} days={slots.length} carName={cars.find((c) => c.id === selected)?.name} forName={forId !== me.id ? people.get(forId)?.name : undefined} />
          ) : null}
          <Button className="tap w-full" type="submit" disabled={!!error || !selected || pending}>
            {editing ? t("common.save") : values.mode === "now" ? t("book.takeNow") : t("book.book")}
          </Button>
        </DrawerFooter>
      </form>
    </Sheet>
  );
}
