import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";
import he from "./he.json";

export type Lang = "en" | "he";

const STORAGE_KEY = "i18nextLng";

/** BCP 47 locale used for Intl formatting and React Aria. 24-hour clock, day-first dates. */
export const LOCALES: Record<Lang, string> = { en: "en-GB", he: "he-IL" };

/** Hebrew unless this device chose English in Settings. */
function detect(): Lang {
  return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "he";
}

function applyToDocument(lang: Lang) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, he: { translation: he } },
  lng: detect(),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

applyToDocument(i18n.language as Lang);
i18n.on("languageChanged", (lng) => {
  localStorage.setItem(STORAGE_KEY, lng);
  applyToDocument(lng as Lang);
});

export function currentLang(): Lang {
  return i18n.language === "he" ? "he" : "en";
}

export default i18n;
