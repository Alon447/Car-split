import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RiDeleteBinLine, RiImageAddLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";

/**
 * A photo picked in a form but not saved yet. `draft` is undefined while unchanged;
 * `{ file: null }` means "remove the photo". `url` previews the picked file.
 */
export interface PhotoDraft {
  file: File | null;
  url?: string;
}

export function usePhotoDraft() {
  const [draft, setDraft] = useState<PhotoDraft>();
  const urlRef = useRef<string | undefined>(undefined);
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );
  const set = (file: File | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = file ? URL.createObjectURL(file) : undefined;
    setDraft({ file, url: urlRef.current });
  };
  return [draft, set] as const;
}

interface PhotoButtonsProps {
  hasPhoto: boolean;
  onChange: (file: File | null) => void;
  isDisabled?: boolean;
}

/** "Add photo" / "Change photo" and "Remove photo", shown under an avatar preview. */
export function PhotoButtons({ hasPhoto, onChange, isDisabled }: PhotoButtonsProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so picking the same file again still counts
          if (file) onChange(file);
        }}
      />
      <Button
        className="tap"
        variant="secondary"
        size="small"
        leadingIcon={RiImageAddLine}
        disabled={isDisabled}
        onClick={() => input.current?.click()}
      >
        {hasPhoto ? t("photo.change") : t("photo.add")}
      </Button>
      {hasPhoto ? (
        <Button
          className="tap"
          variant="danger"
          size="small"
          leadingIcon={RiDeleteBinLine}
          disabled={isDisabled}
          onClick={() => onChange(null)}
        >
          {t("photo.remove")}
        </Button>
      ) : null}
    </div>
  );
}
