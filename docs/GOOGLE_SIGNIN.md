# Turn on Google sign-in

Do this once. It takes about 10 minutes and is free (no credit card).

**Cost and limits.** An app that asks only for name, email and profile picture
(`openid`, `userinfo.email`, `userinfo.profile`) needs no Google review. It has no
100-user cap, and users see no "unverified app" warning
([Google: Audience](https://support.google.com/cloud/answer/15549945),
[Google: app verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/overview)).

## 1. Google Cloud: create the app

1. Open <https://console.cloud.google.com> and sign in with your Google account.
2. Project menu at the top → **New project** → name `Car-split` → **Create**. Make sure it's selected.
3. Menu ☰ → **Google Auth Platform** (or type it in the search bar) → **Get started**
   ([Google: get started](https://support.google.com/cloud/answer/15544987)):
   - **App information:** app name `Car-split`, user support email = your Gmail → Next.
   - **Audience:** **External** → Next. (Not "Personal": that lets only you sign in.)
   - **Contact information:** your email → Next.
   - **Finish:** tick "I agree to the Google API Services: User Data Policy" → Continue → **Create**.

## 2. Google Cloud: scopes and publishing

4. Google Auth Platform → **Data Access** → **Add or remove scopes**. Tick:
   - `openid` (Supabase asks for this one explicitly; it isn't ticked by default)
   - `.../auth/userinfo.email`
   - `.../auth/userinfo.profile`

   Click **Update**, then **Save**. Don't add other scopes; they would trigger a Google review.
5. **Audience:** you can leave it on **Testing** and add no test users. With only the scopes above,
   anyone with a Google account can sign in, sees no warning, and stays signed in past 7 days
   ([Google: Audience](https://support.google.com/cloud/answer/15549945)). "Publish app" is optional;
   if Google asks for App domain details to publish, skip it.

## 3. Google Cloud: create the login client

6. Google Auth Platform → **Clients** → **Create client**:
   - Application type: **Web application**. Name: `Car-split web` (only you see it).
   - **Authorized JavaScript origins:** leave empty. Sign-in goes app → Supabase → Google →
     Supabase → app, so Google only needs Supabase's address. Don't type `localhost` anywhere
     in Google (Google answers "cannot contain a localhost domain"). Localhost belongs in
     Supabase's Redirect URLs (step 8). Leave Branding's "Authorized domains" empty as well.
   - **Authorized redirect URIs** → Add URI (the only required value):
     - `https://zkbqqpjkjxypbkvanxqm.supabase.co/auth/v1/callback`
   - **Create**. Copy the **Client ID** and **Client secret** now. Keep the secret private:
     it goes only into Supabase, never into the app code or git.

## 4. Supabase: connect Google

Dashboard: <https://supabase.com/dashboard/project/zkbqqpjkjxypbkvanxqm>
([Supabase: Login with Google](https://supabase.com/docs/guides/auth/social-login/auth-google)).

7. **Authentication → Sign In / Providers → Google**: turn it on, paste the Client ID and
   Client secret, **Save**. The "Callback URL" shown there should match step 6.
8. **Authentication → URL Configuration**:
   - **Site URL:** your Vercel URL (use `http://localhost:5173` until you deploy).
   - **Redirect URLs:** add `http://localhost:5173/**` and `https://<your-vercel-url>/**`.
9. Leave **Email** turned on: the app will also offer sign-in with a 6-digit email code.

## 5. Try it

10. In `.env.local` the app already points at the hosted project. Once the database is pushed
    (`npx supabase db push`), run `npm run dev:hosted` (the app on localhost, using the hosted
    project instead of the local one) and tap **Continue with Google**.

## What users will see

Google's screen says "Sign in to continue to **zkbqqpjkjxypbkvanxqm.supabase.co**", not
"Car-split". This is cosmetic. Showing your own name needs a custom domain (a paid Supabase add-on) or
Google brand verification (Branding page, a few business days).

## Common errors

| Error | Fix |
|---|---|
| `redirect_uri_mismatch` | The redirect URI in step 6 must be exactly `https://zkbqqpjkjxypbkvanxqm.supabase.co/auth/v1/callback` |
| Back on the app but not signed in, or sent to the wrong site | Add the app's address to the Redirect URLs in step 8 |
| "Access blocked" or a warning screen | Step 4: only the three basic scopes may be selected |
| `Unsupported provider` | Step 7: Google isn't turned on, or wasn't saved |

## Email codes (the second sign-in option)

Supabase's built-in email sender is for testing only: 2 emails an hour, and only to your project's team
([Supabase: rate limits](https://supabase.com/docs/guides/auth/rate-limits)). For real users, connect
a free sender:

1. Create a free [Brevo](https://www.brevo.com/free-smtp-server/) account (300 emails a day).
2. Brevo → **Senders, Domains & Dedicated IPs → Senders**: add and verify your email address.
3. Brevo → **SMTP & API → SMTP**: create an SMTP key. Note the server `smtp-relay.brevo.com`, port `587`, and your login.
4. Supabase → **Authentication → Emails → SMTP Settings**: enable custom SMTP, enter those values,
   sender = the verified address, sender name `Car-split`. Save.
5. Supabase → **Authentication → Rate Limits**: raise emails per hour to about 30.
6. Supabase → **Authentication → Emails → Templates**: the app asks for the 6-digit code, so the
   email must show it. In both **Magic link** and **Confirm signup**, set the subject to
   `Your Car-split code` and paste the body of `supabase/templates/code.html` (it shows `{{ .Token }}`).

Locally you need none of this: codes appear in Mailpit at <http://127.0.0.1:54324>.
