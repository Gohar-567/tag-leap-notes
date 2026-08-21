// db/seed.mjs
//
// Pass 1's seed step: insert the 31 calendar rows and 3 sample people exactly
// as they appear in the EVENTS and PEOPLE objects in reference/tag-leap.html —
// same days, same times, same content, both languages. No invented meetings.
//
// Usage:
//   node db/seed.mjs            # inserts, but refuses if the sheet already has rows
//   node db/seed.mjs --force    # clears existing rows first, then inserts
//
// Reads GOOGLE_SHEET_ID / GOOGLE_SERVICE_ACCOUNT_EMAIL / GOOGLE_PRIVATE_KEY
// from .env.local (falls back to already-exported env vars) — never hardcode
// them here. The service account needs Editor access on the sheet, and the
// sheet needs a tab named exactly "meetings" with the header row from HEADER
// below already in place (see db/SHEET_SETUP.md).

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { randomBytes } from "node:crypto";
import { google } from "googleapis";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

/* ---------- tiny .env.local loader (no dotenv dependency) ---------- */
function loadEnvLocal() {
  const path = join(root, ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2];
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}
loadEnvLocal();

const SHEET_ID = process.env.GOOGLE_SHEET_ID;
const SERVICE_ACCOUNT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
const PRIVATE_KEY = process.env.GOOGLE_PRIVATE_KEY;
if (!SHEET_ID || !SERVICE_ACCOUNT_EMAIL || !PRIVATE_KEY) {
  console.error(
    "GOOGLE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_PRIVATE_KEY must be set (in .env.local or the environment)."
  );
  process.exit(1);
}

const auth = new google.auth.JWT({
  email: SERVICE_ACCOUNT_EMAIL,
  key: PRIVATE_KEY.replace(/\\n/g, "\n"),
  scopes: ["https://www.googleapis.com/auth/spreadsheets"], // read-write — the app itself only ever needs readonly
});
const sheets = google.sheets({ version: "v4", auth });

const SHEET_TAB = "meetings";
const HEADER = [
  "token", "host_slug", "name_slug",
  "name_en", "name_ar", "org_en", "org_ar", "photo_url",
  "note_en", "note_ar", "details_en", "details_ar",
  "day", "start_time", "end_time",
  "status", "viewed_at", "view_count",
];
const LAST_COL = String.fromCharCode(64 + HEADER.length); // "R"

/* ---------- token generator (Pass 3's spec, used early so seeded rows are
   openable now: nanoid, 16 chars, alphabet excludes 0 O l I) ---------- */
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function makeToken(len = 16) {
  const bytes = randomBytes(len);
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

/* ================= EVENTS — ported verbatim from reference/tag-leap.html =================
   [day, start, end, personSlug?]. host_slug below is not encoded in the reference
   (the calendar is shared), so anonymous rows alternate between the two hosts —
   that value is never shown; only the recipient's own row is ever named. */
const EVENTS = [
  [0, "09:00", "09:40"], [0, "09:20", "10:00"], [0, "10:15", "11:00"], [0, "11:15", "12:00"],
  [0, "13:30", "14:15"], [0, "13:45", "14:30"], [0, "15:00", "15:40"], [0, "16:30", "17:15"],

  [1, "09:15", "09:50"], [1, "10:40", "11:20", "ahmed"], [1, "10:50", "11:30"], [1, "11:40", "12:15"],
  [1, "13:00", "13:45"], [1, "14:20", "15:00"], [1, "14:30", "15:15"], [1, "15:30", "16:15"], [1, "17:00", "17:40"],

  [2, "09:30", "10:10"], [2, "10:30", "11:15"], [2, "12:05", "12:45", "noura"], [2, "12:15", "13:00"],
  [2, "14:00", "14:40"], [2, "15:20", "16:00"], [2, "16:45", "17:30"],

  [3, "09:00", "09:45"], [3, "09:15", "10:00"], [3, "10:15", "11:00"], [3, "11:30", "12:15"],
  [3, "13:45", "14:30"], [3, "15:00", "15:35", "khalid"], [3, "16:00", "16:45"],
];

/* ================= PEOPLE — ported verbatim from reference/tag-leap.html ================= */
const PEOPLE = {
  ahmed: {
    host: "gohar",
    slug: "ahmed-al-rashid",
    en: {
      name: "Ahmed Al-Rashid", org: "Fintech · Riyadh",
      note: "You need three senior engineers, not a fixed-scope project.",
      details: [
        "Team of eleven, hiring stalled for four months.",
        "React and Node stack — no migration needed, just capacity.",
        "Wants people embedded in your sprints, not a separate vendor.",
        "I'm sending our staff augmentation rates and two profiles.",
      ],
    },
    ar: {
      name: "أحمد الراشد", org: "التقنية المالية · الرياض",
      note: "ما تحتاجه ثلاثة مهندسين أول، لا مشروعاً بنطاق ثابت.",
      details: [
        "فريق من أحد عشر شخصاً، والتوظيف متوقف منذ أربعة أشهر.",
        "التقنيات المستخدمة React وNode — لا حاجة للترحيل، بل للقدرة الاستيعابية.",
        "يفضّل انضمام المهندسين ضمن فريقكم مباشرة لا كمورّد منفصل.",
        "سأرسل أسعار خدمة تعزيز الفريق وملفين تعريفيين.",
      ],
    },
  },
  noura: {
    host: "faizan",
    slug: "noura-al-otaibi",
    en: {
      name: "Noura Al-Otaibi", org: "Logistics · Jeddah",
      note: "Tracking lives in three systems. A dedicated team gets you one view in ten weeks.",
      details: [
        "Three separate platforms, none of them integrated.",
        "Ops team reconciles by hand every morning.",
        "No in-house engineers — needs delivery owned end to end.",
        "I'm sending the dedicated team model and a phased timeline.",
      ],
    },
    ar: {
      name: "نورة العتيبي", org: "الخدمات اللوجستية · جدة",
      note: "التتبّع موزّع على ثلاثة أنظمة. فريق مخصص يمنحكم لوحة موحّدة خلال عشرة أسابيع.",
      details: [
        "ثلاث منصات منفصلة وغير مترابطة.",
        "فريق العمليات يوفّق البيانات يدوياً كل صباح.",
        "لا يوجد مهندسون داخليون — التنفيذ مطلوب من البداية للنهاية.",
        "سأرسل نموذج الفريق المخصص وجدولاً زمنياً مرحلياً.",
      ],
    },
  },
  khalid: {
    host: "gohar",
    slug: "khalid-nasser",
    en: {
      name: "Khalid Nasser", org: "Retail group",
      note: "The MVP matters more than the roadmap. Let's ship something in eight weeks.",
      details: [
        "Two years of planning, nothing in production.",
        "Board wants a working demo before the next funding round.",
        "Scope needs cutting hard — one journey, not five.",
        "I'm sending two comparable MVP builds we shipped.",
      ],
    },
    ar: {
      name: "خالد ناصر", org: "مجموعة تجزئة",
      note: "النسخة الأولى أهم من خارطة الطريق. لنُطلق شيئاً خلال ثمانية أسابيع.",
      details: [
        "عامان من التخطيط دون إطلاق فعلي.",
        "المجلس يريد نسخة تجريبية عاملة قبل جولة التمويل القادمة.",
        "النطاق يحتاج تقليصاً حاداً — رحلة واحدة لا خمس.",
        "سأرسل مثالين لنسخ أولى أطلقناها.",
      ],
    },
  },
};

/* ================= build rows ================= */
const HOST_ALTERNATION = ["gohar", "faizan"];
let anonCount = 0;
const namedLinks = [];

// Row order matches HEADER exactly — this is what actually gets written.
const rows = EVENTS.map(([day, start_time, end_time, slug]) => {
  if (!slug) {
    anonCount += 1;
    const host_slug = HOST_ALTERNATION[anonCount % 2];
    return [
      "", host_slug, "",
      "", "", "", "", "",
      "", "", "", "",
      String(day), start_time, end_time,
      "draft", "", "0",
    ];
  }

  const p = PEOPLE[slug];
  const token = makeToken();
  namedLinks.push(`/leap/${p.host}/${token}/${p.slug}`);
  return [
    token, p.host, p.slug,
    p.en.name, p.ar.name, p.en.org, p.ar.org, "",
    p.en.note, p.ar.note, p.en.details.join("|"), p.ar.details.join("|"),
    String(day), start_time, end_time,
    "approved", "", "0",
  ];
});

/* ================= run ================= */
const force = process.argv.includes("--force");

const existing = await sheets.spreadsheets.values.get({
  spreadsheetId: SHEET_ID,
  range: `${SHEET_TAB}!A2:A`,
});
const count = (existing.data.values ?? []).length;

if (count > 0 && !force) {
  console.error(
    `${SHEET_TAB} already has ${count} row(s). Refusing to seed on top of existing data.\n` +
    `Re-run with --force to clear the tab first, if that's really what you want.`
  );
  process.exit(1);
}

// Header row is written every time — cheap, and self-heals a sheet someone
// set up without it or with columns in the wrong order.
await sheets.spreadsheets.values.update({
  spreadsheetId: SHEET_ID,
  range: `${SHEET_TAB}!A1:${LAST_COL}1`,
  valueInputOption: "RAW",
  requestBody: { values: [HEADER] },
});

if (count > 0 && force) {
  await sheets.spreadsheets.values.clear({
    spreadsheetId: SHEET_ID,
    range: `${SHEET_TAB}!A2:${LAST_COL}`,
  });
  console.log(`Cleared ${count} existing row(s).`);
}

// RAW, not USER_ENTERED — writes the literal strings ("09:00") instead of
// letting Sheets "helpfully" reinterpret them as time values.
await sheets.spreadsheets.values.append({
  spreadsheetId: SHEET_ID,
  range: `${SHEET_TAB}!A1`,
  valueInputOption: "RAW",
  insertDataOption: "INSERT_ROWS",
  requestBody: { values: rows },
});

console.log(`Inserted ${rows.length} rows (${namedLinks.length} named, ${anonCount} anonymous).\n`);
console.log("Sample notes-page links:");
namedLinks.forEach((link) => console.log(`  ${link}`));
