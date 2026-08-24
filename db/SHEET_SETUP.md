# Google Sheets setup

The datastore is a Google Sheet that already exists — it's the lead-capture
sheet n8n writes to, not one built for this app. `lib/db.ts` reads it
read-only; nothing in this app writes to it (n8n owns writes).

Sheet: `1wewEyy42ctmEYDRF37QkkfEHWu9JKkXzp7DK0O0fHlY`, tab **`Sheet1`**.

## Real columns (as n8n already writes them)

```
lead_id | name | phone | email | company | meeting_summary | status | urgent
| draft_message | booking_url | last_updated | booking_token | meeting_time
| message_sent_at
```

What the app actually reads out of these, and why:

| Column | Used as | Notes |
|---|---|---|
| `booking_token` | the URL token | **Not** the same alphabet BUILD.md's Pass 3 spec describes — n8n's tokens are lowercase+digits, and that's fine; we just read whatever's there. |
| `name` | person's name | Single field — there's no `name_en`/`name_ar` split. |
| `company` | org line | Same idea, single field. |
| `meeting_summary` | the big note | One paragraph, not four bullets. The "What we discussed" expandable section only renders if `details` is non-empty, which it never is from this pipeline today — so it just doesn't show. |
| `booking_url` | where `host_slug` comes from | Parsed out of the URL (`/leap/{host}/...`) with a regex, falling back to `gohar`. There's no dedicated host column. **Fragile** — if the URL shape ever changes upstream, this silently defaults to the wrong host. Ask for a real `host_slug` column if that ever bites. |
| `meeting_time` | the calendar slot | **Empty on every row as of this writing.** Gets filled in later, after the Calendly link is sent and the lead actually books. Assumed to be an ISO 8601 datetime (matching `last_updated`'s format) once populated — **unconfirmed**, verify against the first real value. A blank/unparsable value means "not booked yet," not an error — the page shows the note and CTA without a calendar highlight or "when" line. |
| everything else (`status`, `urgent`, `draft_message`, `phone`, `email`, `last_updated`, `message_sent_at`) | — | Not read by this app. `status` here is n8n's sales-funnel stage (`new`/`ghosted`/...), unrelated to whether a page is public — every row with a `booking_token` is live immediately, no approval gate. |

## What this app deliberately doesn't do

- **No Arabic.** There's no Arabic data anywhere in this pipeline, so the
  EN/AR toggle is dropped for now (see `CLAUDE.md`). `LangToggle.tsx` is
  still in the repo, unused, so restoring it later is a smaller job.
- **No seeding.** There used to be a `db/seed.mjs` that inserted sample rows
  — deleted, because running it against this sheet would write fake demo
  leads into real CRM data. This is n8n's sheet; nothing here should write
  to it.
- **No writes at all.** `lib/db.ts` requests the
  `spreadsheets.readonly` OAuth scope specifically so a bug here can't
  corrupt n8n's data even in principle.

## Environment

```
GOOGLE_SHEET_ID=1wewEyy42ctmEYDRF37QkkfEHWu9JKkXzp7DK0O0fHlY
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=
```

To get a service account: Google Cloud Console → enable the **Google Sheets
API** → create a **Service Account** → create a JSON key for it → pull
`client_email` and `private_key` out of it.

Then **share this specific sheet** with that `client_email` (Viewer is
enough, since the app only ever reads) — someone with edit access on
`1wewEyy42ctmEYDRF37QkkfEHWu9JKkXzp7DK0O0fHlY` needs to do this from the
Sheets UI; I can't grant that access myself.

`GOOGLE_PRIVATE_KEY` is multi-line; `.env.local` can't hold a real newline in
a single value, so paste it with literal `\n` escapes kept intact:

```
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQ...\n-----END PRIVATE KEY-----\n"
```

`lib/db.ts` unescapes `\n` back into real newlines before handing the key to
Google's auth library.
