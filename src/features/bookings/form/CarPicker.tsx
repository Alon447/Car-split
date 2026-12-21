import { useTranslation } from "react-i18next";
import { Label, RadioGroup } from "react-aria-components";
import { RadioCard } from "@/components/base/radio/radio-card";
import { CarAvatar } from "@/components/app/CarAvatar";
import { useLang } from "@/i18n/useLang";
import type { Booking, Car, Profile } from "@/lib/supabase";
import { formatRange } from "@/lib/time";
import { conflictsFor, endOf, startOf } from "../availability";

export interface CarOption {
  car: Car;
  disabled: boolean;
  description: string;
}

/** Availability of every car for the chosen time, or for every day of a repeating booking. */
export function useCarOptions(opts: {
  cars: Car[];
  bookings: Booking[];
  people: Map<string, Profile>;
  windows: { start: Date; end: Date }[];
  repeat: boolean;
  ignoreId?: string;
}): CarOption[] {
  const { t } = useTranslation();
  const { locale, dayLabels } = useLang();
  return opts.cars.map((car) => {
    const clashes = opts.windows.map((w) => conflictsFor(car.id, w.start, w.end, opts.bookings, opts.ignoreId)[0]).filter(Boolean);
    if (opts.repeat) {
      const count = opts.windows.length;
      return {
        car,
        disabled: count > 0 && clashes.length === count,
        description: clashes.length ? t("book.clashes", { clash: clashes.length, count }) : t("book.freeAll", { count }),
      };
    }
    const first = clashes[0];
    return {
      car,
      disabled: !!first,
      description: first
        ? t("book.takenBy", {
            name: opts.people.get(first.user_id)?.name ?? "?",
            range: formatRange(startOf(first), endOf(first), locale, dayLabels),
          })
        : t("book.free"),
    };
  });
}

export function CarPicker({ options, value, onChange }: { options: CarOption[]; value: string | null; onChange: (id: string) => void }) {
  const { t } = useTranslation();
  return (
    <RadioGroup value={value} onChange={onChange} className="flex flex-col gap-1.5">
      <Label className="text-body-medium text-text-primary">{t("book.which")}</Label>
      <div className="flex flex-col gap-2">
        {options.map((o) => (
          <RadioCard
            key={o.car.id}
            value={o.car.id}
            isDisabled={o.disabled}
            title={
              <span className="flex items-center gap-2">
                <CarAvatar name={o.car.name} photo={o.car.avatar_path} emoji={o.car.emoji} color={o.car.emoji_color} size="sm" />
                {o.car.name}
              </span>
            }
            description={o.description}
          />
        ))}
      </div>
      {options.length > 0 && options.every((o) => o.disabled) ? (
        <p className="text-body-regular text-text-error-primary">{t("book.noneFree")}</p>
      ) : null}
    </RadioGroup>
  );
}
