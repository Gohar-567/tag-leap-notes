# Google Sheets setup

Replaces Supabase as the datastore. One sheet, one tab, read server-side only
via a Google service account — same security posture the service-role key had:
the credentials never reach a client component or a commit.

## 1. Enable the API and create a service account

1. In Google Cloud Console, create or pick a project, then enable the
   **Google Sheets API**.
2. Create a **Service Account**, then an **Editor**-scoped key for it, type
   JSON. Download it — you need two fields out of it: `client_email` and
   `private_key`.

## 2. Create the sheet

1. New Google Sheet. Rename the first tab to exactly **`meetings`**.
2. Share the sheet with the service account's `client_email` as **Editor**.
   Without this, both the app and the seed script get a permissions error.
3. Copy the sheet ID out of its URL:
   `https://docs.google.com/spreadsheets/d/`**`THIS_PART`**`/edit`

## 3. Header row

Row 1, columns A–R, exactly:

```
token | host_slug | name_slug | name_en | name_ar | org_en | org_ar | photo_url | note_en | note_ar | details_en | details_ar | day | start_time | end_time | status | viewed_at | view_count
```

`db/seed.mjs` writes this row for you on every run, so you don't have to type
it by hand — just run the seed script once against an empty tab.

Notes on a few columns:
- `details_en` / `details_ar` — the four bullets joined with `|` in one cell
  (there's no array type in Sheets), e.g. `First bullet|Second bullet|Third bullet|Fourth bullet`.
- `day` — `0`–`3` (Mon 31 Aug = `0`).
- `token` — blank for calendar-only rows (the anonymous grey blocks). Only
  rows with a token get a notes page.
- `status` — `draft` / `approved` / `archived`, same lifecycle as before.

## 4. ⚠️ Format `day`, `start_time`, `end_time` as Plain text

**Before typing anything into these three columns**, select them and set
Format ▸ Number ▸ **Plain text**.

Google Sheets otherwise auto-detects `09:00` as a time value and can hand it
back through the API as `9:00:00 AM` depending on locale — which silently
breaks the calendar grid (it expects a literal `"09:00"` string). The app and
`db/seed.mjs` both write with `valueInputOption: RAW`, which sidesteps this on
writes from code — but a **hand-edit typed directly into the Sheets UI** will
still get reinterpreted unless the column is already Plain text.

If you forget and a time looks wrong after editing by hand, that's almost
always this — reformat the column and retype the value.

## 5. Environment

```
GOOGLE_SHEET_ID=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=
```

`GOOGLE_PRIVATE_KEY` is multi-line; `.env.local` can't hold a real newline in
a single value, so paste it with literal `\n` escapes kept intact, e.g.:

```
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQ...\n-----END PRIVATE KEY-----\n"
```

`lib/db.ts` and `db/seed.mjs` both unescape `\n` back into real newlines
before handing the key to Google's auth library.

## 6. Seed it

```bash
npm run seed
```

Refuses to run if the tab already has rows — pass `--force` to clear and
reseed. Prints the three sample notes-page links on success.

---

## No admin UI needed for now

Because this is a live spreadsheet, Gohar and Faizan can edit rows directly —
add a meeting, fill in notes, flip `status` to `approved` — without Pass 4's
password-gated form existing yet. That's the whole point of this trade: less
code, at the cost of the guardrails a real admin form would have (no
duplicate-token check, no atomic view-count increment). Fine for two people
editing carefully over four days.
