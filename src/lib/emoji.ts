/**
 * The emojis people and cars can show instead of their initials (a photo still wins).
 * The database only limits the length, so these lists can change freely.
 */

/**
 * Cars: motor vehicles only. Stick to emojis from Unicode 6–9 so older phones have them
 * (🛻 pickup, Unicode 13, shows as an empty box on Windows and older Android).
 */
export const CAR_EMOJIS = ["🚗", "🚙", "🚕", "🚓", "🏎️", "🚐", "🚚", "🚛", "🚌", "🚑", "🏍️", "🛵"] as const;

/** People: faces, animals and a few hobbies. */
export const PERSON_EMOJIS = [
  "😀", "😎", "🤓", "🥳", "😇", "🤠",
  "🦊", "🐱", "🐶", "🐼", "🦁", "🐸",
  "🌟", "🌈", "⚽", "🎸", "🍕", "🚀",
] as const;
