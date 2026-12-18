/**
 * An invite link opened while signed out: keep it through the sign-in (including the
 * round trip to Google, same tab) and come back to it afterwards. The join page clears it.
 */
const KEY = "car-split.join";

export function savePendingJoin(token: string) {
  sessionStorage.setItem(KEY, token);
}

export function clearPendingJoin() {
  sessionStorage.removeItem(KEY);
}

/** Where to go after signing in: the saved invite, else home. */
export function pathAfterSignIn(): string {
  const token = sessionStorage.getItem(KEY);
  return token ? `/join/${token}` : "/";
}
