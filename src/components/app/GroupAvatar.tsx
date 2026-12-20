import { RiGroupLine } from "@remixicon/react";
import { avatarUrl } from "@/lib/avatars";
import { cx } from "@/utils/cx";

interface GroupAvatarProps {
  /** The group's photo path in the avatars bucket; without one, a group icon is shown. */
  photo?: string | null;
  /** A ready URL (e.g. a preview of a photo not uploaded yet). Wins over `photo`. */
  src?: string;
  size?: "xs" | "lg";
  className?: string;
}

/**
 * A group's avatar: its photo, or a people icon, on a neutral rounded square (like cars,
 * neutral because color belongs to people). Decorative: the group's name is always next to it.
 */
export function GroupAvatar({ photo, src, size = "xs", className }: GroupAvatarProps) {
  const url = src ?? avatarUrl(photo);
  return (
    <span
      aria-hidden
      className={cx(
        "grid shrink-0 place-items-center overflow-hidden border border-border-button-default bg-background-tertiary-default text-foreground-icon-secondary",
        size === "xs" && "size-6 rounded-md",
        size === "lg" && "size-14 rounded-2xl",
        className,
      )}
    >
      {url ? (
        <img src={url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <RiGroupLine className={size === "xs" ? "size-3.5" : "size-7"} />
      )}
    </span>
  );
}
