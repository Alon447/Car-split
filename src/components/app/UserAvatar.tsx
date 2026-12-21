import { Avatar } from "@/components/base/avatar/avatar";
import { avatarUrl } from "@/lib/avatars";
import { colorClasses } from "@/lib/colors";
import { cx } from "@/utils/cx";

interface UserAvatarProps {
  name: string;
  color: number;
  /** Their photo's path in the avatars bucket. Wins over the emoji. */
  photo?: string | null;
  /** A ready URL (e.g. a preview of a photo not uploaded yet). Wins over `photo`. */
  src?: string;
  /** Their emoji, shown instead of the initial when there's no photo. */
  emoji?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

/** Google-style avatar: their photo, or their emoji / first letter on their colored circle. */
export function UserAvatar({ name, color, photo, src, emoji, size = "md", className }: UserAvatarProps) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "?";
  const xl = size === "xl";
  return (
    <Avatar
      size={xl ? "lg" : size}
      initials={emoji || initial}
      src={src ?? avatarUrl(photo)}
      aria-label={name}
      role="img"
      className={cx(
        colorClasses(color).solid,
        "text-text-white",
        xl && "size-16 text-title-1-medium",
        xl && emoji && "text-display-4-regular",
        className,
      )}
    />
  );
}
