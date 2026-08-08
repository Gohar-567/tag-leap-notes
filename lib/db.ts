import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-side only. The service role key must never reach a client component.
let _client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!_client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.");
    }
    _client = createClient(url, key, { auth: { persistSession: false } });
  }
  return _client;
}

export type Localised = {
  name: string;
  org: string;
  note: string;
  details: string[];
};

// `marker` is "mine" on the recipient's own slot and undefined on every other
// block, which the calendar renders as an anonymous grey "Meeting".
export type Event = [day: number, start: string, end: string, marker?: "mine"];

export type Person = {
  day: number;
  host: string;
  photo: string;
  en: Localised;
  ar: Localised;
};

export type PageData = {
  person: Person;
  events: Event[];
};

const HHMM = (t: unknown) => String(t).slice(0, 5);

// Look records up by `token` only — never by host or name. Returns null for an
// unknown token; Pass 3 layers expiry / approval / canonical-redirect on top.
export async function getPageData(token: string): Promise<PageData | null> {
  if (!token) return null;

  const { data: rec } = await db()
    .from("meetings")
    .select("*")
    .eq("token", token)
    .maybeSingle();

  if (!rec) return null;

  // Every real booking on the calendar. Only the recipient's own row is named.
  const { data: all } = await db()
    .from("meetings")
    .select("token,day,start_time,end_time")
    .order("day", { ascending: true })
    .order("start_time", { ascending: true });

  const events: Event[] = (all ?? []).map((r) => [
    r.day as number,
    HHMM(r.start_time),
    HHMM(r.end_time),
    r.token === rec.token ? "mine" : undefined,
  ]);

  const person: Person = {
    day: rec.day,
    host: rec.host_slug,
    photo: rec.photo_url || "",
    en: {
      name: rec.name_en,
      org: rec.org_en,
      note: rec.note_en,
      details: rec.details_en ?? [],
    },
    ar: {
      name: rec.name_ar,
      org: rec.org_ar,
      note: rec.note_ar,
      details: rec.details_ar ?? [],
    },
  };

  return { person, events };
}
