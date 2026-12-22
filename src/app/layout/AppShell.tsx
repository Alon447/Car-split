import { Suspense, lazy, useEffect } from "react";
import { Navigate, Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import { RiAddLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { BookingSheets } from "@/features/bookings/BookingSheets";
import { useSheet } from "@/features/bookings/sheets";
import { GroupProvider, useMe } from "@/features/groups/CurrentGroup";
import { useMyGroups } from "@/features/groups/queries";
import { useCurrentUser } from "@/features/people/CurrentUser";
import { useLang } from "@/i18n/useLang";
import { syncPush } from "@/lib/push";
import { loadChunk } from "@/lib/staleChunks";
import { useRealtimeSync } from "@/lib/realtime";
import { BottomTabs } from "./BottomTabs";
import { FullScreenSpinner } from "./FullScreenSpinner";
import { SideNav } from "./SideNav";

const WelcomePage = lazy(() =>
  loadChunk(() => import("@/features/groups/WelcomePage")).then((m) => ({ default: m.WelcomePage })),
);

/** Route guard: signed out → /login; in no group yet → welcome (create or join); else the app. */
export function AppShell() {
  const { session, profile, isLoading } = useCurrentUser();
  const userId = session?.user.id;
  const groups = useMyGroups(userId);
  useRealtimeSync(userId);

  if (isLoading || (userId && groups.isLoading)) return <FullScreenSpinner />;
  if (!session || !profile) return <Navigate to="/login" replace />;
  if (!groups.data?.length)
    return (
      <Suspense fallback={<FullScreenSpinner />}>
        <WelcomePage />
      </Suspense>
    );
  return (
    <GroupProvider groups={groups.data}>
      <Shell />
    </GroupProvider>
  );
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
      {/* Width and centering come from each page's <Page>. */}
      <main className="pb-tabs w-full min-w-0 flex-1 px-4 md:px-8 md:pb-12">
        <Outlet />
      </main>
      {/* Phones only: on wider windows "New booking" sits in the side navigation. It rides on the
          tab bar, so it's always just above it, whatever the phone does with the bottom edge. */}
      <BottomTabs
        action={
          <Button
            size="medium"
            leadingIcon={RiAddLine}
            onClick={() => open({ kind: "book" })}
            className="absolute bottom-full end-4 mb-4 h-12 rounded-full px-4 shadow-lg"
          >
            {t("nav.book")}
          </Button>
        }
      />
      <BookingSheets />
    </div>
  );
}
