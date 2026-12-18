import { Suspense, useMemo, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import { TemplateCopyProvider } from "@/components/foundations/template-copy/template-copy";
import { CurrentUserProvider, useCurrentUser } from "@/features/people/CurrentUser";
import { translateBoardUI } from "@/i18n/boardui";
import { useLang } from "@/i18n/useLang";
import { queryClient } from "@/lib/query";
import { useRealtimeSync } from "@/lib/realtime";
import { LazyToaster } from "@/lib/toast";

function RealtimeSync() {
  useRealtimeSync(useCurrentUser().session?.user.id);
  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  const { lang, locale } = useLang();
  const translate = useMemo(() => translateBoardUI(lang), [lang]);

  return (
    <QueryClientProvider client={queryClient}>
      <DirectionProvider locale={locale}>
        <TemplateCopyProvider translate={translate}>
          <CurrentUserProvider>
            <RealtimeSync />
            {children}
            <Suspense fallback={null}>
              <LazyToaster position="top-center" />
            </Suspense>
          </CurrentUserProvider>
        </TemplateCopyProvider>
      </DirectionProvider>
    </QueryClientProvider>
  );
}
