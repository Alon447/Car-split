import { useEffect } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { RiGroupLine } from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Card } from "@/components/app/Section";
import { FullScreenSpinner } from "@/app/layout/FullScreenSpinner";
import { AuthLayout } from "@/features/people/LoginPage";
import { useCurrentUser } from "@/features/people/CurrentUser";
import { toast } from "@/lib/toast";
import { rememberGroup } from "./CurrentGroup";
import { clearPendingJoin, savePendingJoin } from "./pendingJoin";
import { useInviteInfo, useJoinGroup } from "./queries";

/** /join/:token, the invite link. Signed out: sign in first, then come back here. */
export function JoinPage() {
  const { token = "" } = useParams();
  const { session, isLoading } = useCurrentUser();
  if (isLoading) return <FullScreenSpinner />;
  if (!session) {
    savePendingJoin(token);
    return <Navigate to="/login" replace />;
  }
  return <JoinCard token={token} />;
}

function JoinCard({ token }: { token: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: info, isLoading } = useInviteInfo(token);
  const join = useJoinGroup();
  useEffect(clearPendingJoin, []);

  if (isLoading) return <FullScreenSpinner />;

  const open = (groupId: string) => {
    rememberGroup(groupId);
    navigate("/", { replace: true });
  };

  let title: string;
  let text: string | null = null;
  let action: React.ReactNode;
  if (!info) {
    title = t("join.notFound");
    text = t("join.notFoundText");
  } else if (!info.valid) {
    title = t("join.expired");
    text = t("join.expiredText", { name: info.inviter ?? t("join.anAdmin") });
  } else if (info.is_member) {
    title = t("join.alreadyIn", { group: info.group_name });
    action = (
      <Button className="tap w-full" onClick={() => open(info.group_id)}>
        {t("join.open")}
      </Button>
    );
  } else {
    title = info.inviter ? t("join.invited", { name: info.inviter, group: info.group_name }) : info.group_name;
    text = t("join.text");
    action = (
      <Button
        className="tap w-full"
        disabled={join.isPending}
        onClick={() =>
          join.mutate(token, {
            onSuccess: (groupId) => {
              toast.success(t("join.joined", { group: info.group_name }));
              open(groupId);
            },
          })
        }
      >
        {t("join.join")}
      </Button>
    );
  }

  return (
    <AuthLayout>
      <Card className="mt-8 flex w-full max-w-sm flex-col items-center gap-3 text-center">
        <RiGroupLine className="size-8 text-foreground-icon-secondary" aria-hidden />
        <h1 className="text-title-3-semibold text-text-primary">{title}</h1>
        {text ? <p className="text-body-regular text-text-secondary">{text}</p> : null}
        <div className="mt-2 flex w-full flex-col gap-2">
          {action}
          <Button variant={action ? "ghost" : "secondary"} className="tap w-full" onClick={() => navigate("/", { replace: true })}>
            {action ? t("join.notNow") : t("join.toApp")}
          </Button>
        </div>
      </Card>
    </AuthLayout>
  );
}
