import { avatarUrl } from "@/lib/avatars";
import { carColorClass } from "@/lib/colors";
import { cx } from "@/utils/cx";

/** "Mazda 3" → "M3", "Toyota Corolla" → "TC", "מאזדה" → "מ". */
export function carInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? "")
    .join("")
    .toUpperCase();
}

interface CarAvatarProps {
  name: string;
  /** The car's photo path in the avatars bucket. Wins over the emoji. */
  photo?: string | null;
  /** A ready URL (e.g. a preview of a photo not uploaded yet). Wins over `photo`. */
  src?: string;
  /** Shown instead of the initials when there's no photo. */
  emoji?: string | null;
  /** Background tint 1..6 (`cars.emoji_color`); 1 = neutral. */
  color?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * A car's avatar: its photo, emoji or initials on a rounded square. Square, so a car never
 * looks like a person (round). The background is neutral unless an admin picked one of the
 * pale car tints (guidelines.md → Color). Decorative: the car's name is always next to it.
 */
export function CarAvatar({ name, photo, src, emoji, color, size = "md", className }: CarAvatarProps) {
  const url = src ?? avatarUrl(photo);
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center overflow-hidden border border-border-button-default text-text-secondary select-none",
        carColorClass(color),
        size === "sm" && "size-7 rounded-lg",
        size === "md" && "size-10 rounded-xl",
        size === "lg" && "size-14 rounded-2xl",
        !url && !emoji && size === "sm" && "text-caption-2-semibold",
        !url && !emoji && size === "md" && "text-body-2-semibold",
        !url && !emoji && size === "lg" && "text-headline-semibold",
        !url && emoji && size === "sm" && "text-body-medium",
        !url && emoji && size === "md" && "text-title-2-medium",
        !url && emoji && size === "lg" && "text-display-4-regular",
        className,
      )}
    >
      {url ? (
        <img src={url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : emoji ? (
        <span className="leading-none">{emoji}</span>
      ) : (
        <bdi>{carInitials(name)}</bdi>
      )}
    </span>
  );
}
