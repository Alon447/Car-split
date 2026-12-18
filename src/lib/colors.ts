/**
 * Person and car colors are stored as 1..8 and mapped onto BoardUI's
 * categorical chart tokens, so they work in light and dark mode.
 * Class names are written out in full so Tailwind can find them.
 */
export const COLOR_IDS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

interface ColorClasses {
  /** Solid fill with white text (avatars, dots). */
  solid: string;
  /** Soft tinted surface with a colored start border (booking blocks). */
  soft: string;
}

const COLORS: Record<number, ColorClasses> = {
  1: { solid: "bg-chart-1-active", soft: "bg-chart-1/15 border-chart-1-active" },
  2: { solid: "bg-chart-2-active", soft: "bg-chart-2/15 border-chart-2-active" },
  3: { solid: "bg-chart-3-active", soft: "bg-chart-3/15 border-chart-3-active" },
  4: { solid: "bg-chart-4-active", soft: "bg-chart-4/15 border-chart-4-active" },
  5: { solid: "bg-chart-5-active", soft: "bg-chart-5/15 border-chart-5-active" },
  6: { solid: "bg-chart-6-active", soft: "bg-chart-6/15 border-chart-6-active" },
  7: { solid: "bg-chart-7-active", soft: "bg-chart-7/15 border-chart-7-active" },
  8: { solid: "bg-chart-9-active", soft: "bg-chart-9/15 border-chart-9-active" },
};

export function colorClasses(color: number | null | undefined): ColorClasses {
  return COLORS[color ?? 1] ?? COLORS[1];
}
