import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { RiArrowLeftLine } from "@remixicon/react";
import { addDays, startOfDay } from "date-fns";
import { Button } from "@/components/base/buttons/button";
import { Textarea } from "@/components/base/textarea/textarea";
import { toast } from "@/lib/toast";
import { CarIcon } from "@/components/app/CarIcon";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, Section } from "@/components/app/Section";
import type { Car } from "@/lib/supabase";
import { useNow } from "@/lib/useNow";
import { endOf, getCarStatus } from "@/features/bookings/availability";
import { BookingRow } from "@/features/bookings/BookingRow";
import { useBookingsInRange } from "@/features/bookings/queries";
import { useProfileMap } from "@/features/people/queries";
import { useCars, useUpdateCarNotes } from "./queries";
import { StatusChip } from "./StatusChip";

export function CarPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { data: cars, isLoading } = useCars();
  const car = cars?.find((c) => c.id === id);

  const back = (
    <Button className="tap" variant="secondary" size="small" iconOnly leadingIcon={RiArrowLeftLine} aria-label={t("common.back")} onClick={() => navigate(-1)} />
  );

  if (isLoading) return <PageHeader title="" leading={back} />;
  if (!car) {
    return (
      <>
        <PageHeader title={t("car.notFound")} leading={back} />
      </>
    );
  }
  return <CarDetails car={car} back={back} />;
}

function CarDetails({ car, back }: { car: Car; back: React.ReactNode }) {
  const { t } = useTranslation();
  const now = useNow();
  const people = useProfileMap();
  const today = startOfDay(now);
  const { data: all = [] } = useBookingsInRange(today, addDays(today, 30));
  const bookings = all.filter((b) => b.car_id === car.id && endOf(b) > now);
  const status = getCarStatus(car.id, all, now);
  const [notes, setNotes] = useState(car.notes ?? "");
  const saveNotes = useUpdateCarNotes();

  return (
    <>
      <PageHeader title={car.name} leading={back} />
      <div className="flex flex-col gap-6">
        <Card className="flex items-center gap-3">
          <CarIcon color={car.color} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-headline-semibold text-text-primary">{car.name}</span>
            {car.plate ? <bdi dir="ltr" className="text-body-regular text-text-secondary">{car.plate}</bdi> : null}
          </div>
          <StatusChip status={status} />
        </Card>

        <Section title={t("car.notes")}>
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              saveNotes.mutate({ id: car.id, notes }, { onSuccess: () => toast.success(t("car.notesSaved")) });
            }}
          >
            <Textarea aria-label={t("car.notes")} placeholder={t("car.notesPlaceholder")} value={notes} onChange={setNotes} maxLength={1000} rows={3} autoResize />
            <Button type="submit" size="small" className="tap self-end" disabled={saveNotes.isPending || notes === (car.notes ?? "")}>
              {t("common.save")}
            </Button>
          </form>
        </Section>

        <Section title={t("car.upcoming")} bare>
          <Card className="flex flex-col p-2">
            {bookings.length ? (
              bookings.map((b) => <BookingRow key={b.id} booking={b} person={people.get(b.user_id)} now={now} showPerson />)
            ) : (
              <p className="p-2 text-body-regular text-text-secondary">{t("car.noUpcoming")}</p>
            )}
          </Card>
        </Section>
      </div>
    </>
  );
}
