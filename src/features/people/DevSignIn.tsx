import { Button } from "@/components/base/buttons/button";
import { supabase } from "@/lib/supabase";
import { showError } from "@/lib/query";

/**
 * LOCAL DEVELOPMENT ONLY (rendered under `import.meta.env.DEV`, stripped from builds).
 * Signs in as a sample person without Google or email: supabase/local.sql creates them
 * as password users (<name>@family.test). "New person" makes a fresh account with no
 * groups, to try the welcome screen and invite links.
 */
const SAMPLE = ["Alon", "Dana", "Yossi", "Noa", "Itay"];
const PASSWORD = "local-dev-only";

async function signInAs(name: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: `${name.toLowerCase()}@family.test`, password: PASSWORD });
  if (error) showError(error);
}

async function signUpNew() {
  const id = Math.random().toString(36).slice(2, 7);
  const { error } = await supabase.auth.signUp({
    email: `new-${id}@family.test`,
    password: PASSWORD,
    options: { data: { name: `New ${id}` } },
  });
  if (error) showError(error);
}

export function DevSignIn() {
  return (
    <div className="mt-10 flex w-full max-w-sm flex-col gap-2 rounded-2xl border border-dashed border-border-button-default p-3">
      <span className="text-caption-1-medium text-text-tertiary">Local test sign-in (not in the real app)</span>
      <div className="flex flex-wrap gap-2">
        {SAMPLE.map((name) => (
          <Button key={name} size="small" variant="secondary" className="tap" onClick={() => void signInAs(name)}>
            {name}
          </Button>
        ))}
        <Button size="small" variant="secondary" className="tap" onClick={() => void signUpNew()}>
          New person
        </Button>
      </div>
    </div>
  );
}
