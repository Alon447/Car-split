import { Label, Radio, RadioGroup } from "react-aria-components";
import { useTranslation } from "react-i18next";
import { cx } from "@/utils/cx";

const NONE = "none";

interface EmojiPickerProps {
  label: string;
  emojis: readonly string[];
  /** The chosen emoji, or null for the initials. */
  value: string | null;
  onChange: (emoji: string | null) => void;
  /** What "no emoji" shows: the person's initial or the car's initials. */
  initials: string;
  isDisabled?: boolean;
}

/** A wrapping grid of emojis; the first cell means "no emoji, show the initials". */
export function EmojiPicker({ label, emojis, value, onChange, initials, isDisabled }: EmojiPickerProps) {
  const { t } = useTranslation();
  const cell = ({ isSelected, isFocusVisible }: { isSelected: boolean; isFocusVisible: boolean }) =>
    cx(
      "tap grid size-10 cursor-pointer place-items-center rounded-xl border transition-colors",
      isSelected
        ? "border-accent-500 bg-pill-tab-blue-selected-background"
        : "border-border-button-default bg-background-primary-default hover:border-border-button-hover",
      isFocusVisible && "ring-2 ring-border-focus-ring",
    );
  return (
    <RadioGroup
      value={value ?? NONE}
      onChange={(v) => onChange(v === NONE ? null : v)}
      orientation="horizontal"
      isDisabled={isDisabled}
      className="flex flex-col gap-1.5"
    >
      <Label className="text-body-medium text-text-primary">{label}</Label>
      <div className="flex flex-wrap gap-2">
        <Radio value={NONE} aria-label={t("photo.noEmoji")} className={cell}>
          <bdi className="text-body-2-semibold text-text-secondary">{initials || "?"}</bdi>
        </Radio>
        {emojis.map((e) => (
          <Radio key={e} value={e} aria-label={e} className={cell}>
            <span className="text-title-2-medium leading-none">{e}</span>
          </Radio>
        ))}
      </div>
    </RadioGroup>
  );
}
