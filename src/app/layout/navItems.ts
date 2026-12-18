import {
  RiCalendarFill,
  RiCalendarLine,
  RiCarFill,
  RiCarLine,
  RiFileList3Fill,
  RiFileList3Line,
  RiSettings3Fill,
  RiSettings3Line,
} from "@remixicon/react";

export const NAV_ITEMS = [
  { to: "/", end: true, label: "nav.now", icon: RiCarLine, activeIcon: RiCarFill },
  { to: "/schedule", end: false, label: "nav.schedule", icon: RiCalendarLine, activeIcon: RiCalendarFill },
  { to: "/my", end: false, label: "nav.my", icon: RiFileList3Line, activeIcon: RiFileList3Fill },
  { to: "/settings", end: false, label: "nav.settings", icon: RiSettings3Line, activeIcon: RiSettings3Fill },
] as const;
