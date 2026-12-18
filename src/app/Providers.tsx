import { useMemo, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/base/toast/toast";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import { TemplateCopyProvider } from "@/components/foundations/template-copy/template-copy";
import { CurrentUserProvider } from "@/features/people/CurrentUser";
import { translateBoardUI } from "@/i18n/boardui";
import { useLang } from "@/i18n/useLang";
import { queryClient } from "@/lib/query";
import { useRealtimeSync } from "@/lib/realtime";

function RealtimeSync() {
  useRealtimeSync();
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
            <Toaster position="top-center" />
          </CurrentUserProvider>
        </TemplateCopyProvider>
      </DirectionProvider>
    </QueryClientProvider>
  );
}
