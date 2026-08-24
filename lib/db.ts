import "server-only";
import { google, sheets_v4 } from "googleapis";

// Server-side only. The service-account key must never reach a client component.
//
// This reads the REAL "Sheet1" tab n8n's lead-capture flow already writes to —
// not a schema we designed. Its columns:
//
//   lead_id | name | phone | email | company | meeting_summary | status | urgent
//   | draft_message | booking_url | last_updated | booking_token | meeting_time
//   | message_sent_at
//
// Consequences of reusing n8n's shape as-is (see CLAUDE.md for the full story):
// - No Arabic fields exist here — the EN/AR toggle is dropped for this pipeline.
// - No day/start/end columns — `meeting_time` is a single instant, populated
//   later (after the Calendly link is sent) rather than at row-creation time.
//   Its exact format is UNCONFIRMED since it's empty in every row seen so far;
//   parseMeetingTime() assumes ISO 8601 with an offset, matching the format
//   `last_updated`/`message_sent_at` already use. Verify against the first
//   real value once Calendly starts filling it in.
// - No host_slug column — host is parsed out of `booking_url`
//   (".../leap/{host}/...") with a fallback to "gohar". Fragile if that URL
//   shape ever changes upstream; ask for a dedicated column if this bites.
// - No approval gate — every row with a booking_token is live immediately,
//   matching how n8n already auto-sends the WhatsApp message.
const SHEET_TAB = "Sheet1";
const HEADER = [
  "lead_id", "name", "phone", "email", "company", "meeting_summary", "status", "urgent",
  "draft_message", "booking_url", "last_updated", "booking_token", "meeting_time", "message_sent_at",
] as const;
const RANGE = `${SHEET_TAB}!A2:${String.fromCharCode(64 + HEADER.length)}`;

let _sheets: sheets_v4.Sheets | null = null;
function client(): sheets_v4.Sheets {
  if (!_sheets) {
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const key = process.env.GOOGLE_PRIVATE_KEY;
    if (!email || !key) {
      throw new Error("GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY must be set.");
    }
    const auth = new google.auth.JWT({
      email,
      // .env.local can't hold real newlines in a single-line value, so the key
      // is stored with literal "\n" escapes and unescaped here.
      key: key.replace(/\\n/g, "\n"),
      scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
    });
    _sheets = google.sheets({ version: "v4", auth });
  }
  return _sheets;
}

function sheetId(): string {
  const id = process.env.GOOGLE_SHEET_ID;
  if (!id) throw new Error("GOOGLE_SHEET_ID must be set.");
  return id;
}

type Row = Record<(typeof HEADER)[number], string>;

// Every call re-reads the whole tab. At the traffic this app sees, that's a
// non-issue, and it keeps the app reading the same live truth n8n writes to.
async function readRows(): Promise<Row[]> {
  const res = await client().spreadsheets.values.get({
    spreadsheetId: sheetId(),
    range: RANGE,
    valueRenderOption: "FORMATTED_VALUE",
  });
  const values = res.data.values ?? [];
  return values
    .map((cells) => {
      const row = {} as Row;
      HEADER.forEach((key, i) => { row[key] = (cells[i] ?? "").toString(); });
      return row;
    })
    .filter((r) => r.lead_id !== "");
}

type Slot = { day: number; start: string; end: string };

// LEAP Riyadh, 31 Aug – 3 Sep 2026, in the event's local timezone.
const LEAP_DAY_INDEX: Record<string, number> = {
  "2026-08-31": 0,
  "2026-09-01": 1,
  "2026-09-02": 2,
  "2026-09-03": 3,
};
const RIYADH_TZ_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Riyadh",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hour12: false,
});
const riyadhParts = (d: Date) =>
  Object.fromEntries(RIYADH_TZ_FMT.formatToParts(d).map((p) => [p.type, p.value])) as Record<string, string>;

// meeting_time isn't populated anywhere yet (empty in every row seen so far) —
// see the file header comment. Assumes a 30-min slot, matching the Calendly
// event type. Returns null for blank/unparsable/out-of-week values, which
// page.tsx treats as "not booked yet" rather than erroring.
function parseMeetingTime(raw: string): Slot | null {
  if (!raw) return null;
  const start = new Date(raw);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + 30 * 60_000);

  const sp = riyadhParts(start);
  const ep = riyadhParts(end);
  const day = LEAP_DAY_INDEX[`${sp.year}-${sp.month}-${sp.day}`];
  if (day === undefined) return null;

  return { day, start: `${sp.hour}:${sp.minute}`, end: `${ep.hour}:${ep.minute}` };
}

function parseHost(bookingUrl: string): string {
  const slug = bookingUrl?.match(/\/leap\/([a-z]+)\//i)?.[1]?.toLowerCase();
  return slug === "faizan" ? "faizan" : "gohar";
}

export type Person = {
  slot: Slot | null; // null = no confirmed meeting time yet
  host: string;
  photo: string;
  name: string;
  org: string;
  note: string;
  details: string[]; // always [] from this pipeline today — kept in case bullets come back
};

// `marker` is "mine" on the recipient's own slot and undefined on every other
// block, which the calendar renders as an anonymous grey "Meeting".
export type Event = [day: number, start: string, end: string, marker?: "mine"];

export type PageData = {
  person: Person;
  events: Event[];
};

// Look records up by token only — never by host or name. Returns null for an
// unknown token; Pass 3 layers expiry / canonical-redirect on top.
export async function getPageData(token: string): Promise<PageData | null> {
  if (!token) return null;

  const rows = await readRows();
  const rec = rows.find((r) => r.booking_token === token);
  if (!rec) return null;

  // Only rows with a confirmed slot show up on the shared calendar at all —
  // an unbooked lead contributes nothing to render, named or anonymous.
  const events: Event[] = rows
    .map((r) => ({ token: r.booking_token, slot: parseMeetingTime(r.meeting_time) }))
    .filter((r): r is { token: string; slot: Slot } => r.slot !== null)
    .map(({ token: tok, slot }) => [slot.day, slot.start, slot.end, tok === token ? "mine" : undefined]);

  const person: Person = {
    slot: parseMeetingTime(rec.meeting_time),
    host: parseHost(rec.booking_url),
    photo: "",
    name: rec.name,
    org: rec.company,
    note: rec.meeting_summary,
    details: [],
  };

  return { person, events };
}

// Minimal lookup for the OG card route. No approval gate here — any row with
// a token is live, matching n8n's existing auto-send behaviour.
export async function getOgData(token: string): Promise<{ name: string } | null> {
  if (!token) return null;
  const rows = await readRows();
  const rec = rows.find((r) => r.booking_token === token);
  if (!rec) return null;
  return { name: rec.name };
}
