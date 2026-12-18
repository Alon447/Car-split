// Sends phone notifications (Web Push). Called only by the database:
// a trigger on new bookings / repeating bookings, and a 5-minute reminder timer.
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { messages, type Lang } from "./messages.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

interface Message {
  title: string;
  body: string;
  url: string;
  tag: string;
}
type Build = (lang: Lang, profileId: string) => Message;

/** Send to every phone of these people, each in its own language. Dead subscriptions are removed. */
async function sendTo(profileIds: string[], build: Build) {
  if (profileIds.length === 0) return 0;
  const { data: subs = [] } = await db.from("push_subscriptions").select("*").in("profile_id", profileIds);
  let sent = 0;
  await Promise.all(
    (subs ?? []).map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(build(s.lang as Lang, s.profile_id)),
          { TTL: 60 * 60 },
        );
        sent++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
        else console.error("push failed", status, err);
      }
    }),
  );
  return sent;
}

/** The rest of the group, and which of them are in more than one group (their title names the group). */
async function othersInGroup(groupId: string, profileId: string) {
  const { data } = await db.from("group_members").select("profile_id").eq("group_id", groupId).neq("profile_id", profileId);
  const ids = (data ?? []).map((m) => m.profile_id as string);
  const { data: all } = ids.length ? await db.from("group_members").select("profile_id").in("profile_id", ids) : { data: [] };
  const count = new Map<string, number>();
  for (const m of all ?? []) count.set(m.profile_id, (count.get(m.profile_id) ?? 0) + 1);
  const several = new Set([...count].filter(([, n]) => n > 1).map(([id]) => id));
  return { ids, several };
}

const titleFor = (car: string, group: string, several: Set<string>, profileId: string) =>
  several.has(profileId) ? `${car} (${group})` : car;

async function bookingCreated(bookingId: string) {
  const { data: b } = await db.from("bookings").select("*, cars(name), profiles(name), groups(name)").eq("id", bookingId).maybeSingle();
  if (!b) return 0;
  const start = new Date(b.start_at);
  const end = new Date(b.end_at);
  const takenNow = start.getTime() <= Date.now() + 60_000;
  const { ids, several } = await othersInGroup(b.group_id, b.user_id);
  return sendTo(ids, (lang, profileId) => ({
    title: titleFor(b.cars.name, b.groups.name, several, profileId),
    body: takenNow ? messages.took(lang, b.profiles.name, end) : messages.booked(lang, b.profiles.name, start, end),
    url: `/?sheet=booking&id=${b.id}`,
    tag: `booking-${b.id}`,
  }));
}

async function seriesCreated(seriesId: string) {
  const { data: s } = await db.from("booking_series").select("*, cars(name), profiles(name), groups(name)").eq("id", seriesId).maybeSingle();
  if (!s) return 0;
  const { ids, several } = await othersInGroup(s.group_id, s.user_id);
  return sendTo(ids, (lang, profileId) => ({
    title: titleFor(s.cars.name, s.groups.name, several, profileId),
    body: messages.series(lang, s.profiles.name, s.weekdays, s.start_time, s.end_time, new Date(`${s.ends_on}T12:00:00Z`)),
    url: "/schedule",
    tag: `series-${s.id}`,
  }));
}

/** Claim a reminder in the log first, so two overlapping runs never send it twice. */
async function claim(bookingId: string, kind: "start" | "end") {
  const { data } = await db.from("notify_log").upsert({ booking_id: bookingId, kind }, { ignoreDuplicates: true }).select();
  return (data?.length ?? 0) > 0;
}

async function reminders() {
  const now = new Date();
  const soon = new Date(now.getTime() + 15 * 60_000);
  let sent = 0;

  const { data: starting } = await db
    .from("bookings")
    .select("*, cars(name)")
    .gt("start_at", now.toISOString())
    .lte("start_at", soon.toISOString());
  for (const b of starting ?? []) {
    if (!(await claim(b.id, "start"))) continue;
    sent += await sendTo([b.user_id], (lang) => ({
      title: b.cars.name,
      body: messages.startsSoon(lang, new Date(b.start_at)),
      url: `/?sheet=booking&id=${b.id}`,
      tag: `start-${b.id}`,
    }));
  }

  const { data: ending } = await db
    .from("bookings")
    .select("*, cars(name)")
    .lt("start_at", now.toISOString())
    .gt("end_at", now.toISOString())
    .lte("end_at", soon.toISOString());
  for (const b of ending ?? []) {
    if (!(await claim(b.id, "end"))) continue;
    sent += await sendTo([b.user_id], (lang) => ({
      title: b.cars.name,
      body: messages.endsSoon(lang, new Date(b.end_at)),
      url: `/?sheet=booking&id=${b.id}`,
      tag: `end-${b.id}`,
    }));
  }
  return sent;
}

Deno.serve(async (req) => {
  if (req.headers.get("x-notify-secret") !== Deno.env.get("NOTIFY_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const payload = await req.json().catch(() => ({}));
  const handlers: Record<string, () => Promise<number>> = {
    booking_created: () => bookingCreated(payload.booking_id),
    series_created: () => seriesCreated(payload.series_id),
    reminders,
  };
  const handler = handlers[payload.type];
  if (!handler) return new Response("unknown type", { status: 400 });
  return Response.json({ sent: await handler() });
});
