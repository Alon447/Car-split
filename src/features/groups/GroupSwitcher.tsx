import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RiAddLine, RiArrowDownSLine, RiCheckLine } from "@remixicon/react";
import { Dropdown, DropdownDivider, DropdownItem, DropdownPopover, DropdownTrigger } from "@/components/base/dropdown/dropdown";
import { GroupAvatar } from "@/components/app/GroupAvatar";
import { cx } from "@/utils/cx";
import { useGroup } from "./CurrentGroup";
import { GroupNameDialog } from "./GroupNameDialog";

/** The current group's name; opens a menu to switch groups or start a new one. */
export function GroupSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { group, groups, switchTo } = useGroup();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <Dropdown isOpen={open} onOpenChange={setOpen}>
        <DropdownTrigger
          aria-label={t("groups.switch", { name: group.name })}
          className={cx(
            "tap inline-flex max-w-full min-w-0 cursor-pointer items-center gap-1 rounded-lg px-1 text-body-medium text-text-primary outline-none",
            "hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring",
            className,
          )}
        >
          <GroupAvatar photo={group.avatarPath} />
          <span className="truncate">{group.name}</span>
          <RiArrowDownSLine className={cx("size-5 shrink-0 text-foreground-icon-secondary transition-transform", open && "rotate-180")} aria-hidden />
        </DropdownTrigger>
        <DropdownPopover aria-label={t("groups.yourGroups")} placement="bottom start" className="min-w-56">
          {groups.map((g) => (
            <DropdownItem
              key={g.id}
              selected={g.id === group.id}
              className="tap"
              onSelect={() => {
                switchTo(g.id);
                setOpen(false);
              }}
            >
              <GroupAvatar photo={g.avatarPath} />
              <span className="min-w-0 flex-1 truncate">{g.name}</span>
              {g.id === group.id ? <RiCheckLine className="size-5 shrink-0 text-text-accent" aria-hidden /> : null}
            </DropdownItem>
          ))}
          <DropdownDivider />
          <DropdownItem
            className="tap"
            onSelect={() => {
              setOpen(false);
              setCreating(true);
            }}
          >
            <RiAddLine className="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden />
            {t("groups.new")}
          </DropdownItem>
        </DropdownPopover>
      </Dropdown>
      <GroupNameDialog isOpen={creating} onOpenChange={setCreating} onCreated={switchTo} />
    </>
  );
}
