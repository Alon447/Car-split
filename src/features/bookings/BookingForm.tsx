import { useTranslation } from "react-i18next";
import { Button } from "@/components/base/buttons/button";
import { DrawerBody, DrawerFooter, DrawerHeader } from "@/components/base/drawer/drawer";
import { Input } from "@/components/base/input/input";
import { Spinner } from "@/components/base/spinner/spinner";
import { Switch } from "@/components/base/switch/switch";
import { toast } from "@/components/base/toast/toast";
import { useLang } from "@/i18n/useLang";
import type { Booking } from "@/lib/supabase";
import { dateToSql, formatShortDate, timeToSql } from "@/lib/time";
import { useCars } from "@/features/cars/queries";
import { useMe } from "@/features/people/CurrentUser";
import { useProfileMap } from "@/features/people/queries";
import { CarPicker, useCarOptions } from "./form/CarPicker";
import { RepeatFields } from "./form/RepeatFields";
import { initialValues, useBookingForm, type FormValues } from "./form/useBookingForm";
import { WhenFields } from "./form/WhenFields";
import { useBooking, useBookingsInRange, useCreateBooking, useCreateSeries, useUpdateBooking } from "./queries";
import { Sheet } from "./Sheet";
import { useSheet, type Sheet as SheetState } from "./sheets";

type Prefill = Extract<SheetState, { kind: "book" }>;

/** New booking (optionally repeating) or edit an existing one. */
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
  const people = useProfileMap();
  const { close, open } = useSheet();
  const { data: cars = [] } = useCars();
  const form = useBookingForm(initial, editing);
  const { values, set, start, end, slots, error, range } = form;
  const { data: bookings = [] } = useBookingsInRange(range[0], range[1]);

  const options = useCarOptions({
    cars,
    bookings,
    people,
    windows: values.repeat ? slots : [{ start, end }],
    repeat: values.repeat,
    ignoreId: editing?.id,
  });
  const selected = options.find((o) => o.car.id === values.carId && !o.disabled)?.car.id ?? null;

  const create = useCreateBooking();
  const update = useUpdateBooking();
  const createSeries = useCreateSeries();
  const pending = create.isPending || update.isPending || createSeries.isPending;

  const submit = () => {
    if (error || !selected) return;
    const note = values.note.trim() || null;
    if (values.repeat) {
      createSeries.mutate(
        {
          car_id: selected,
          user_id: me.id,
          weekdays: values.weekdays,
          start_time: timeToSql(values.startTime),
          end_time: timeToSql(values.endTime),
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
        { id: editing.id, car_id: selected, start_at: start.toISOString(), end_at: end.toISOString(), note },
        { onSuccess: () => open({ kind: "booking", id: editing.id }) },
      );
    } else {
      create.mutate(
        { car_id: selected, user_id: me.id, start_at: start.toISOString(), end_at: end.toISOString(), note },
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
        <DrawerBody className="flex flex-col gap-5">
          {!editing ? (
            <Switch isSelected={values.repeat} onChange={(repeat) => set({ repeat })}>
              {t("book.repeat")}
            </Switch>
          ) : null}

          {values.repeat ? <RepeatFields values={values} set={set} count={slots.length} /> : <WhenFields values={values} set={set} />}

          {error ? (
            <p role="alert" className="text-body-regular text-text-error-primary">
              {t(`book.${error}`)}
            </p>
          ) : (
            <CarPicker options={options} value={selected} onChange={(carId) => set({ carId })} />
          )}

          <Input label={t("common.note")} placeholder={t("common.notePlaceholder")} value={values.note} onChange={(note) => set({ note })} maxLength={200} />
        </DrawerBody>
        <DrawerFooter>
          <Button variant="secondary" onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={!!error || !selected || pending}>
            {editing ? t("common.save") : t("book.book")}
          </Button>
        </DrawerFooter>
      </form>
    </Sheet>
  );
}
