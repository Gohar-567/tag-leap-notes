import "server-only";
import { google, sheets_v4 } from "googleapis";

// Server-side only. The service-account key must never reach a client component.
//
// The sheet has one tab named "meetings" with a header row matching HEADER
// below, columns A–R. Rows with a blank `token` are calendar-only blocks (the
// anonymous "Meeting" chips); rows with a token have a notes page.
//
// IMPORTANT — format the day/start_time/end_time columns as Plain text
// (Format ▸ Number ▸ Plain text) before typing into them. Google Sheets
// otherwise "helpfully" reinterprets "09:00" as a time value and can hand it
// back as "9:00:00 AM", which silently breaks the calendar. RAW writes from
// this file and db/seed.mjs already avoid that; manual edits in the Sheets UI
// don't, unless the column is plain text.
const SHEET_TAB = "meetings";
const HEADER = [
  "token", "host_slug", "name_slug",
  "name_en", "name_ar", "org_en", "org_ar", "photo_url",
  "note_en", "note_ar", "details_en", "details_ar",
  "day", "start_time", "end_time",
  "status", "viewed_at", "view_count",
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

// Every call re-reads the whole tab. At ~30-60 rows and this app's traffic
// (a handful of opens over four days) that's a non-issue, and it keeps the
// code honest instead of caching data that a hand-edit in the Sheet could
// make stale.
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
    .filter((r) => r.day !== "" && r.start_time !== "" && r.end_time !== "");
}

// Defends against Sheets rendering a plain-text-formatted "09:00" back with
// trailing seconds ("09:00:00"). Does NOT handle 12-hour "9:00 AM" — that's
// what the plain-text-column requirement above is for.
const HHMM = (t: unknown) => {
  const s = String(t ?? "").trim();
  const m = s.match(/^(\d{1,2}):(\d{2})/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : s.slice(0, 5);
};

const splitDetails = (v: string) =>
  v.split("|").map((s) => s.trim()).filter(Boolean);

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

// Look records up by `token` only — never by host or name. Returns null for an
// unknown token; Pass 3 layers expiry / approval / canonical-redirect on top.
export async function getPageData(token: string): Promise<PageData | null> {
  if (!token) return null;

  const rows = await readRows();
  const rec = rows.find((r) => r.token === token);
  if (!rec) return null;

  // Every real booking on the calendar. Only the recipient's own row is named.
  const events: Event[] = rows
    .map((r): Event => [
      Number(r.day),
      HHMM(r.start_time),
      HHMM(r.end_time),
      r.token && r.token === token ? "mine" : undefined,
    ])
    .sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));

  const person: Person = {
    day: Number(rec.day),
    host: rec.host_slug,
    photo: rec.photo_url || "",
    en: {
      name: rec.name_en,
      org: rec.org_en,
      note: rec.note_en,
      details: splitDetails(rec.details_en),
    },
    ar: {
      name: rec.name_ar,
      org: rec.org_ar,
      note: rec.note_ar,
      details: splitDetails(rec.details_ar),
    },
  };

  return { person, events };
}

// Minimal lookup for the OG card route — never leaks whether a token exists
// beyond an empty name; the caller decides what an unapproved/unknown token gets.
export async function getOgData(token: string): Promise<{ name: string; status: string } | null> {
  if (!token) return null;
  const rows = await readRows();
  const rec = rows.find((r) => r.token === token);
  if (!rec) return null;
  return { name: rec.name_en, status: rec.status };
}
