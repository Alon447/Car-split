import { useId } from "react";
import type { Time } from "@internationalized/date";
import { TimeField } from "@/components/base/time-field/time-field";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { sqlToTime, timeToSql } from "@/lib/time";

interface TimeInputProps {
  "aria-label": string;
  value: Time;
  onChange: (value: Time) => void;
  hint?: string;
}

/**
 * Time of day. On touch screens this is the phone's own time picker (a scroll
 * wheel on iPhone and Android), which is much easier than tapping tiny hour
 * and minute boxes. With a mouse it is BoardUI's typed TimeField.
 */
export function TimeInput({ "aria-label": label, value, onChange, hint }: TimeInputProps) {
  const touch = useMediaQuery("(pointer: coarse)");
  const hintId = useId();

  if (!touch) {
    return <TimeField aria-label={label} value={value} onChange={(v) => v && onChange(v)} hourCycle={24} hint={hint} />;
  }
  return (
    <div className="flex flex-col gap-1">
      <input
        type="time"
        step={900}
        dir="ltr"
        aria-label={label}
        aria-describedby={hint ? hintId : undefined}
        value={timeToSql(value)}
        onChange={(e) => e.target.value && onChange(sqlToTime(e.target.value))}
        className="h-11 w-full rounded-2lg bg-background-tertiary-default px-3 text-body-regular text-text-primary tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring"
      />
      {hint ? (
        <span id={hintId} className="text-caption-1-regular text-text-secondary">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
