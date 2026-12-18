import { useTranslation } from "react-i18next";
import { LOCALES, type Lang } from "./index";

export function useLang() {
  const { i18n, t } = useTranslation();
  const lang: Lang = i18n.language === "he" ? "he" : "en";
  return {
    lang,
    locale: LOCALES[lang],
    setLang: (next: Lang) => void i18n.changeLanguage(next),
    dayLabels: { today: t("common.today"), tomorrow: t("common.tomorrow"), yesterday: t("common.yesterday") },
  };
}
