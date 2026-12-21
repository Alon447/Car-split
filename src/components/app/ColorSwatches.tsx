import { Label, Radio, RadioGroup } from "react-aria-components";
import { RiCheckLine } from "@remixicon/react";
import { CAR_COLOR_IDS, COLOR_IDS, carColorClass, colorClasses } from "@/lib/colors";
import { cx } from "@/utils/cx";

interface ColorSwatchesProps {
  label: string;
  value: number;
  onChange: (color: number) => void;
  /** "person": the 8 solid person colors (round). "car": the 6 pale car tints (square). */
  kind?: "person" | "car";
}

/** A row of person colors or car background tints. */
export function ColorSwatches({ label, value, onChange, kind = "person" }: ColorSwatchesProps) {
  const car = kind === "car";
  const ids = car ? CAR_COLOR_IDS : COLOR_IDS;
  return (
    <RadioGroup
      value={String(value)}
      onChange={(v) => onChange(Number(v))}
      orientation="horizontal"
      className="flex flex-col gap-1.5"
    >
      <Label className="text-body-medium text-text-primary">{label}</Label>
      <div className="flex flex-wrap gap-2">
        {ids.map((id) => (
          <Radio
            key={id}
            value={String(id)}
            aria-label={`${label} ${id}`}
            className={({ isFocusVisible }) =>
              cx(
                "grid size-9 cursor-pointer place-items-center",
                car
                  ? cx("rounded-xl border border-border-button-default text-text-primary", carColorClass(id))
                  : cx("rounded-full text-text-white", colorClasses(id).solid),
                isFocusVisible && "ring-2 ring-border-focus-ring ring-offset-2",
              )
            }
          >
            {({ isSelected }) => (isSelected ? <RiCheckLine className="size-5" aria-hidden /> : null)}
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}
