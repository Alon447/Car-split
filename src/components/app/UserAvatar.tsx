import { Avatar } from "@/components/base/avatar/avatar";
import { colorClasses } from "@/lib/colors";
import { cx } from "@/utils/cx";

interface UserAvatarProps {
  name: string;
  color: number;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

/** Google-style avatar: the first letter on a solid colored circle. */
export function UserAvatar({ name, color, size = "md", className }: UserAvatarProps) {
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "?";
  const xl = size === "xl";
  return (
    <Avatar
      size={xl ? "lg" : size}
      initials={initial}
      aria-label={name}
      role="img"
      className={cx(colorClasses(color).solid, "text-text-white", xl && "size-16 text-title-1-medium", className)}
    />
  );
}
