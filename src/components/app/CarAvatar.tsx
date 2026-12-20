import { avatarUrl } from "@/lib/avatars";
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
  /** The car's photo path in the avatars bucket; without one, the initials are shown. */
  photo?: string | null;
  /** A ready URL (e.g. a preview of a photo not uploaded yet). Wins over `photo`. */
  src?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * A car's avatar: its photo, or its initials, on a rounded square. Square, so a car never
 * looks like a person (round, colored); neutral, because color is reserved for people and
 * status (guidelines.md → Color). Decorative: the car's name is always next to it.
 */
export function CarAvatar({ name, photo, src, size = "md", className }: CarAvatarProps) {
  const url = src ?? avatarUrl(photo);
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center overflow-hidden border border-border-button-default bg-background-tertiary-default text-text-secondary select-none",
        size === "sm" && "size-7 rounded-lg text-caption-2-semibold",
        size === "md" && "size-10 rounded-xl text-body-2-semibold",
        size === "lg" && "size-14 rounded-2xl text-headline-semibold",
        className,
      )}
    >
      {url ? (
        <img src={url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <bdi>{carInitials(name)}</bdi>
      )}
    </span>
  );
}
