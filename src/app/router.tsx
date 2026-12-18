import { createBrowserRouter, Navigate } from "react-router";
import { CarPage } from "@/features/cars/CarPage";
import { MyBookingsPage } from "@/features/bookings/MyBookingsPage";
import { NowPage } from "@/features/now/NowPage";
import { WelcomePage } from "@/features/people/WelcomePage";
import { SchedulePage } from "@/features/schedule/SchedulePage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { AppShell } from "./layout/AppShell";

export const router = createBrowserRouter([
  { path: "/welcome", element: <WelcomePage /> },
  {
    element: <AppShell />,
    children: [
      { index: true, element: <NowPage /> },
      { path: "schedule", element: <SchedulePage /> },
      { path: "my", element: <MyBookingsPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "cars/:id", element: <CarPage /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
