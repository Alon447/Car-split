import { useTranslation } from "react-i18next";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control/segmented-control";
import { useLang } from "@/i18n/useLang";
import type { Lang } from "@/i18n";

export function LanguageSwitch() {
  const { t } = useTranslation();
  const { lang, setLang } = useLang();
  return (
    <SegmentedControl
      aria-label={t("settings.language")}
      selectedKeys={[lang]}
      onSelectionChange={(keys) => {
        const next = [...keys][0];
        if (next) setLang(next as Lang);
      }}
    >
      <SegmentedControlItem id="en" className="tap">English</SegmentedControlItem>
      <SegmentedControlItem id="he" lang="he" className="tap">
        עברית
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
