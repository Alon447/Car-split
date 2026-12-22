import { createBrowserRouter, Navigate } from "react-router";
import { NowPage } from "@/features/now/NowPage";
import { loadChunk } from "@/lib/staleChunks";
import { AppError } from "./AppError";
import { AppShell } from "./layout/AppShell";

// The Now page ships with the app. Every other page downloads the first
// time it is opened, so the app starts faster on phones. Every lazy import goes
// through loadChunk (recovers after a deploy, docs/DEPLOY.md "Stale page files").
export const router = createBrowserRouter([
  {
    // Any error below (a page file that didn't load, a crash) shows AppError, not the developer page.
    errorElement: <AppError />,
    children: [
      { path: "/login", lazy: () => loadChunk(() => import("@/features/people/LoginPage")).then((m) => ({ Component: m.LoginPage })) },
      { path: "/join/:token", lazy: () => loadChunk(() => import("@/features/groups/JoinPage")).then((m) => ({ Component: m.JoinPage })) },
      {
        element: <AppShell />,
        children: [
          { index: true, element: <NowPage /> },
          { path: "schedule", lazy: () => loadChunk(() => import("@/features/schedule/SchedulePage")).then((m) => ({ Component: m.SchedulePage })) },
          { path: "my", lazy: () => loadChunk(() => import("@/features/bookings/MyBookingsPage")).then((m) => ({ Component: m.MyBookingsPage })) },
          { path: "group", lazy: () => loadChunk(() => import("@/features/groups/GroupPage")).then((m) => ({ Component: m.GroupPage })) },
          { path: "settings", lazy: () => loadChunk(() => import("@/features/settings/SettingsPage")).then((m) => ({ Component: m.SettingsPage })) },
          { path: "cars/:id", lazy: () => loadChunk(() => import("@/features/cars/CarPage")).then((m) => ({ Component: m.CarPage })) },
        ],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
