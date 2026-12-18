import {
  RiCalendarFill,
  RiCalendarLine,
  RiCarFill,
  RiCarLine,
  RiFileList3Fill,
  RiFileList3Line,
  RiGroupFill,
  RiGroupLine,
} from "@remixicon/react";

// Personal settings open from your avatar (page header on phones, bottom of the side navigation).
export const NAV_ITEMS = [
  { to: "/", end: true, label: "nav.now", icon: RiCarLine, activeIcon: RiCarFill },
  { to: "/schedule", end: false, label: "nav.schedule", icon: RiCalendarLine, activeIcon: RiCalendarFill },
  { to: "/my", end: false, label: "nav.my", icon: RiFileList3Line, activeIcon: RiFileList3Fill },
  { to: "/group", end: false, label: "nav.group", icon: RiGroupLine, activeIcon: RiGroupFill },
] as const;
