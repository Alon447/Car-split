import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiAddLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";

/** Optional, so it stays a small "Add a note" link until wanted (progressive disclosure). */
export function NoteField({ value, onChange }: { value: string; onChange: (note: string) => void }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(value !== "");
  if (!open) {
    return (
      <Button variant="ghost" size="small" leadingIcon={RiAddLine} className="tap self-start" onClick={() => setOpen(true)}>
        {t("book.addNote")}
      </Button>
    );
  }
  return (
    <Input
      label={t("common.note")}
      placeholder={t("common.notePlaceholder")}
      value={value}
      onChange={onChange}
      maxLength={200}
      autoFocus={value === ""}
    />
  );
}
