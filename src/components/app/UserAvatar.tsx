import { Avatar } from "@/components/base/avatar/avatar";
import { avatarUrl } from "@/lib/avatars";
import { colorClasses } from "@/lib/colors";
import { cx } from "@/utils/cx";

interface UserAvatarProps {
  name: string;
  color: number;
  /** Their photo's path in the avatars bucket; without one, the initial is shown. */
  photo?: string | null;
  /** A ready URL (e.g. a preview of a photo not uploaded yet). Wins over `photo`. */
  src?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

/** Google-style avatar: their photo, or the first letter on a solid colored circle. */
export function UserAvatar({ name, color, photo, src, size = "md", className }: UserAvatarProps) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "?";
  const xl = size === "xl";
  return (
    <Avatar
      size={xl ? "lg" : size}
      initials={initial}
      src={src ?? avatarUrl(photo)}
      aria-label={name}
      role="img"
      className={cx(colorClasses(color).solid, "text-text-white", xl && "size-16 text-title-1-medium", className)}
    />
  );
}
