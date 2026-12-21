/**
 * Person colors, stored as 1..8 and mapped to the `person-*` tokens in
 * src/styles/app.css. Only people get a color; see the palette notes there.
 * Class names are written out in full so Tailwind can find them.
 */
export const COLOR_IDS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

interface ColorClasses {
  /** Solid fill for white initials (avatars, swatches). */
  solid: string;
  /** Tinted surface with a colored start border (timeline blocks). */
  soft: string;
}

const COLORS: Record<number, ColorClasses> = {
  1: { solid: "bg-person-1", soft: "bg-person-1/15 border-person-1" },
  2: { solid: "bg-person-2", soft: "bg-person-2/15 border-person-2" },
  3: { solid: "bg-person-3", soft: "bg-person-3/15 border-person-3" },
  4: { solid: "bg-person-4", soft: "bg-person-4/15 border-person-4" },
  5: { solid: "bg-person-5", soft: "bg-person-5/15 border-person-5" },
  6: { solid: "bg-person-6", soft: "bg-person-6/15 border-person-6" },
  7: { solid: "bg-person-7", soft: "bg-person-7/15 border-person-7" },
  8: { solid: "bg-person-8", soft: "bg-person-8/15 border-person-8" },
};

export function colorClasses(color: number | null | undefined): ColorClasses {
  return COLORS[color ?? 1] ?? COLORS[1];
}

/**
 * Car avatar backgrounds, stored as `cars.emoji_color` 1..6. 1 is the neutral square
 * (the default); 2–6 are soft tints (`car-bg-*` in app.css), kept away from the accent
 * blue and the status lime/amber/rose so a car never reads as a button or a status.
 */
export const CAR_COLOR_IDS = [1, 2, 3, 4, 5, 6] as const;

const CAR_COLORS: Record<number, string> = {
  1: "bg-background-tertiary-default",
  2: "bg-car-bg-2",
  3: "bg-car-bg-3",
  4: "bg-car-bg-4",
  5: "bg-car-bg-5",
  6: "bg-car-bg-6",
};

export function carColorClass(color: number | null | undefined): string {
  return CAR_COLORS[color ?? 1] ?? CAR_COLORS[1];
}
