import { Button } from "@/components/base/buttons/button";
import { supabase } from "@/lib/supabase";
import { showError } from "@/lib/query";

/**
 * LOCAL DEVELOPMENT ONLY (rendered under `import.meta.env.DEV`, stripped from builds).
 * Signs in as a sample family member without Google: supabase/local.sql gives them
 * *.test emails, and the first click creates a password user, which the database
 * links to the profile exactly like a Google sign-in.
 */
const SAMPLE = ["Alon", "Dana", "Yossi", "Noa", "Itay"];
const PASSWORD = "local-dev-only";

async function signInAs(name: string) {
  const email = `${name.toLowerCase()}@family.test`;
  const first = await supabase.auth.signInWithPassword({ email, password: PASSWORD });
  if (!first.error) return;
  const created = await supabase.auth.signUp({ email, password: PASSWORD });
  if (created.error) showError(created.error);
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
      </div>
    </div>
  );
}
