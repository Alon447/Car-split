import { createBrowserRouter, Navigate } from "react-router";
import { NowPage } from "@/features/now/NowPage";
import { AppShell } from "./layout/AppShell";

// The Now page ships with the app. Every other page downloads the first
// time it is opened, so the app starts faster on phones.
export const router = createBrowserRouter([
  { path: "/login", lazy: () => import("@/features/people/LoginPage").then((m) => ({ Component: m.LoginPage })) },
  { path: "/join/:token", lazy: () => import("@/features/groups/JoinPage").then((m) => ({ Component: m.JoinPage })) },
  {
    element: <AppShell />,
    children: [
      { index: true, element: <NowPage /> },
      { path: "schedule", lazy: () => import("@/features/schedule/SchedulePage").then((m) => ({ Component: m.SchedulePage })) },
      { path: "my", lazy: () => import("@/features/bookings/MyBookingsPage").then((m) => ({ Component: m.MyBookingsPage })) },
      { path: "group", lazy: () => import("@/features/groups/GroupPage").then((m) => ({ Component: m.GroupPage })) },
      { path: "settings", lazy: () => import("@/features/settings/SettingsPage").then((m) => ({ Component: m.SettingsPage })) },
      { path: "cars/:id", lazy: () => import("@/features/cars/CarPage").then((m) => ({ Component: m.CarPage })) },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
