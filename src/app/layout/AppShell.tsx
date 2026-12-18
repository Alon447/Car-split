import { Suspense, lazy, useEffect } from "react";
import { Navigate, Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import { RiAddLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Spinner } from "@/components/base/spinner/spinner";
import { BookingSheets } from "@/features/bookings/BookingSheets";
import { useSheet } from "@/features/bookings/sheets";
import { useCurrentUser, useMe } from "@/features/people/CurrentUser";
import { useLang } from "@/i18n/useLang";
import { syncPush } from "@/lib/push";
import { BottomTabs } from "./BottomTabs";
import { SideNav } from "./SideNav";

const NotFamilyPage = lazy(() => import("@/features/people/LoginPage").then((m) => ({ default: m.NotFamilyPage })));

/** Route guard: signed out → /login; signed in but not a family member → explain. */
export function AppShell() {
  const { session, me, isLoading } = useCurrentUser();
  if (isLoading) return <FullScreenSpinner />;
  if (!session) return <Navigate to="/login" replace />;
  if (!me)
    return (
      <Suspense fallback={<FullScreenSpinner />}>
        <NotFamilyPage />
      </Suspense>
    );
  return <Shell />;
}

function Shell() {
  const { t } = useTranslation();
  const { open } = useSheet();
  const me = useMe();
  const { lang } = useLang();

  // Notifications follow the person and language chosen on this device.
  useEffect(() => {
    void syncPush(me.id, lang).catch(() => {});
  }, [me.id, lang]);
  return (
    <div className="min-h-dvh bg-background-secondary-default md:flex">
      <SideNav />
      <main className="mx-auto w-full max-w-3xl min-w-0 flex-1 px-4 pb-32 md:px-8 md:pb-12 lg:max-w-6xl">
        <Outlet />
      </main>
      {/* Phones only: on wider windows "New booking" sits in the side navigation. */}
      <Button
        size="medium"
        leadingIcon={RiAddLine}
        onClick={() => open({ kind: "book" })}
        className="fixed bottom-20 end-4 z-30 h-12 rounded-full px-4 shadow-lg md:hidden"
      >
        {t("nav.book")}
      </Button>
      <BottomTabs />
      <BookingSheets />
    </div>
  );
}

export function FullScreenSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center bg-background-secondary-default">
      <Spinner size="lg" />
    </div>
  );
}
