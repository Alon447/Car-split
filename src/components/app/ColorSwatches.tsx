import { Label, Radio, RadioGroup } from "react-aria-components";
import { RiCheckLine } from "@remixicon/react";
import { COLOR_IDS, colorClasses } from "@/lib/colors";
import { cx } from "@/utils/cx";

interface ColorSwatchesProps {
  label: string;
  value: number;
  onChange: (color: number) => void;
}

/** A row of the 8 person/car colors. */
export function ColorSwatches({ label, value, onChange }: ColorSwatchesProps) {
  return (
    <RadioGroup
      value={String(value)}
      onChange={(v) => onChange(Number(v))}
      orientation="horizontal"
      className="flex flex-col gap-1.5"
    >
      <Label className="text-body-medium text-text-primary">{label}</Label>
      <div className="flex flex-wrap gap-2">
        {COLOR_IDS.map((id) => (
          <Radio
            key={id}
            value={String(id)}
            aria-label={`${label} ${id}`}
            className={({ isFocusVisible }) =>
              cx(
                "grid size-9 cursor-pointer place-items-center rounded-full text-text-white",
                colorClasses(id).solid,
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
