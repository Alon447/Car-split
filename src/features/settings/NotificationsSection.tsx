import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch } from "@/components/base/switch/switch";
import { Section } from "@/components/app/Section";
import { useMe } from "@/features/groups/CurrentGroup";
import { useLang } from "@/i18n/useLang";
import { disablePush, enablePush, getPushState, type PushState } from "@/lib/push";
import { showError } from "@/lib/query";

export function NotificationsSection() {
  const { t } = useTranslation();
  const { lang } = useLang();
  const me = useMe();
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getPushState().then(setState);
  }, []);

  if (state === null || state === "unsupported") return null;

  const toggle = async (on: boolean) => {
    setBusy(true);
    try {
      setState(on ? await enablePush(me.id, lang) : await disablePush());
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title={t("notifications.title")}>
      <div className="flex flex-col gap-3">
        <Switch isSelected={state === "on"} isDisabled={busy || state !== "on" && state !== "off"} onChange={toggle} className="tap">
          {t("notifications.toggle")}
        </Switch>
        {state === "needs-install" ? <p className="text-body-regular text-text-secondary">{t("notifications.needsInstall")}</p> : null}
        {state === "blocked" ? <p className="text-body-regular text-text-error-primary">{t("notifications.blocked")}</p> : null}
        <ul className="flex list-disc flex-col gap-1 ps-5 text-body-regular text-text-secondary">
          <li>{t("notifications.whatBooked")}</li>
          <li>{t("notifications.whatStart")}</li>
          <li>{t("notifications.whatEnd")}</li>
        </ul>
      </div>
    </Section>
  );
}
