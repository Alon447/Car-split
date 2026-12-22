import { useEffect } from "react";
import { useRouteError } from "react-router";
import { useTranslation } from "react-i18next";
import { RiRefreshLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { isChunkLoadError } from "@/lib/staleChunks";

/**
 * Shown instead of React Router's developer error page when a screen fails.
 * Ships with the app (not lazy): it must work exactly when page files don't load.
 */
export function AppError() {
  const { t } = useTranslation();
  const error = useRouteError();
  const loadFailed = isChunkLoadError(error);

  useEffect(() => console.error(error), [error]);

  return (
    <div className="grid min-h-dvh place-items-center bg-background-secondary-default px-6">
      <div role="alert" className="flex max-w-sm flex-col items-center gap-3 text-center">
        <h1 className="text-title-3-semibold text-text-primary">
          {loadFailed ? t("app.loadFailedTitle") : t("app.crashTitle")}
        </h1>
        <p className="text-body-regular text-text-secondary">
          {loadFailed ? t("app.loadFailedBody") : t("app.crashBody")}
        </p>
        <Button className="tap mt-2" leadingIcon={RiRefreshLine} onClick={() => window.location.reload()}>
          {t("app.reload")}
        </Button>
      </div>
    </div>
  );
}
