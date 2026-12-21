import { useTranslation } from "react-i18next";
import { ChoiceChip } from "@/components/app/ChoiceChip";
import { UserAvatar } from "@/components/app/UserAvatar";
import type { Profile } from "@/lib/supabase";

interface PersonPickerProps {
  people: Profile[];
  meId: string;
  value: string;
  onChange: (id: string) => void;
}

/**
 * "For whom?": admins can book for anyone in the group. You come first and are the default,
 * so booking for yourself needs no extra tap. The database allows it for admins only (RLS).
 */
export function PersonPicker({ people, meId, value, onChange }: PersonPickerProps) {
  const { t } = useTranslation();
  const ordered = [...people].sort((a, b) => Number(b.id === meId) - Number(a.id === meId));
  return (
    <div role="group" aria-labelledby="person-picker-label" className="flex flex-col gap-1.5">
      <span id="person-picker-label" className="text-body-medium text-text-primary">
        {t("book.forWhom")}
      </span>
      <div className="flex flex-wrap gap-2">
        {ordered.map((p) => (
          <ChoiceChip key={p.id} active={p.id === value} onClick={() => onChange(p.id)}>
            <UserAvatar name={p.name} color={p.color} photo={p.avatarPath} emoji={p.emoji} size="xs" />
            {p.id === meId ? t("common.you") : p.name}
          </ChoiceChip>
        ))}
      </div>
    </div>
  );
}
