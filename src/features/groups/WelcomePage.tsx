import { useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { Card } from "@/components/app/Section";
import { AuthLayout } from "@/features/people/LoginPage";
import { useCurrentUser } from "@/features/people/CurrentUser";
import { rememberGroup } from "./CurrentGroup";
import { tokenFromLink, useCreateGroup } from "./queries";

/** Signed in but in no group yet: start one, or use an invite link someone sent. */
export function WelcomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile, signOut } = useCurrentUser();
  const create = useCreateGroup();
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [touched, setTouched] = useState<"name" | "link" | null>(null);
  const token = tokenFromLink(link);

  const createGroup = () => {
    setTouched("name");
    if (name.trim() === "") return;
    create.mutate(name, { onSuccess: (id) => rememberGroup(id) });
  };

  const join = () => {
    setTouched("link");
    if (token) navigate(`/join/${token}`);
  };

  return (
    <AuthLayout>
      <h1 className="mt-6 text-center text-title-1-semibold text-text-primary">{t("welcome.title", { name: profile?.name ?? "" })}</h1>
      <p className="mt-1 max-w-sm text-center text-body-regular text-text-secondary">{t("welcome.text")}</p>

      <div className="mt-8 flex w-full max-w-sm flex-col gap-4">
        <Card>
          <form
            className="flex flex-col gap-3"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              createGroup();
            }}
          >
            <h2 className="text-headline-semibold text-text-primary">{t("welcome.create")}</h2>
            <Input
              label={t("groups.name")}
              placeholder={t("groups.namePlaceholder")}
              value={name}
              onChange={setName}
              maxLength={40}
              isInvalid={touched === "name" && name.trim() === ""}
              errorMessage={t("settings.nameRequired")}
            />
            <Button type="submit" className="tap w-full" disabled={create.isPending}>
              {t("groups.create")}
            </Button>
          </form>
        </Card>

        <Card>
          <form
            className="flex flex-col gap-3"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              join();
            }}
          >
            <h2 className="text-headline-semibold text-text-primary">{t("welcome.haveLink")}</h2>
            <Input
              label={t("welcome.link")}
              hint={t("welcome.linkHint")}
              inputDir="ltr"
              value={link}
              onChange={setLink}
              isInvalid={touched === "link" && !token}
              errorMessage={t("welcome.linkInvalid")}
            />
            <Button type="submit" variant="secondary" className="tap w-full">
              {t("join.join")}
            </Button>
          </form>
        </Card>

        <Button variant="ghost" className="tap" onClick={() => void signOut()}>
          {t("settings.signOut")}
        </Button>
      </div>
    </AuthLayout>
  );
}
