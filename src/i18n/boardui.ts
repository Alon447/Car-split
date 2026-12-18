/** Hebrew for the built-in English labels inside BoardUI components. */
const HE: Record<string, string> = {
  Cancel: "ביטול",
  Apply: "אישור",
  Close: "סגירה",
  Confirm: "אישור",
  Date: "תאריך",
  "Select date": "בחירת תאריך",
  "Dark mode": "מצב כהה",
  "Light mode": "מצב בהיר",
  "Use light mode": "מעבר למצב בהיר",
  "Use dark mode": "מעבר למצב כהה",
  Theme: "ערכת נושא",
  Notifications: "התראות",
  Loading: "טוען",
  "Previous month": "החודש הקודם",
  "Next month": "החודש הבא",
};

export function translateBoardUI(lang: string) {
  return (text: string) => (lang === "he" ? (HE[text] ?? text) : text);
}
