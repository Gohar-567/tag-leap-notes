# TAG Solutions — LEAP follow-up links

Personalised post-meeting pages for LEAP Riyadh, 31 Aug – 3 Sep 2026.

Two people attend: **Gohar Naveed** (Founder) and **Faizan Ahmed Abbas**
(VP of Business Growth). They are attending, not exhibiting — no booth.

Leads are captured and the WhatsApp message sent by an **n8n workflow**, not
typed in by hand — see "Data source" below. The prospect gets a private link
showing their note, a Book a call CTA, and the shared LEAP calendar behind
the modal. Every other meeting on that calendar is anonymous; only the
recipient's own slot is named.

**Launch date is 31 August. It is not moving.** Prefer shipping the simple
version over building the complete one.

---

## Stack

- Next.js (App Router) on Vercel
- Google Sheets — server-side, **read-only**, via a Google service account
  (see `db/SHEET_SETUP.md`). Was Supabase/Postgres through Pass 2; switched
  because the real datastore turned out to already exist: an n8n lead-capture
  workflow writes to a sheet (`Sheet1`), and this app just reads it. No
  writes happen from this codebase — n8n owns the data.
- No CMS, no auth library, no Pass 4 admin form — n8n's Sheet is the only
  editing surface, and it isn't this app's to write to.

---

## Data source — this changes what the app can promise

The sheet this app reads (`db/SHEET_SETUP.md` has the full column list) was
built for an n8n lead-capture flow, not for this app. That has real
consequences, not just a different column layout:

- **No Arabic anywhere in the pipeline.** The EN/AR toggle is **suspended**
  (see Hard constraints below) — there's nothing to switch to.
- **No four bullets.** Leads get one AI-drafted `meeting_summary` paragraph,
  not discrete notes typed by Gohar/Faizan after a conversation. The "What
  we discussed" expandable section only renders when there's real bullet
  content, which today there never is.
- **The calendar slot isn't known at send time.** `meeting_time` is empty
  when the WhatsApp message goes out, filled in later once the lead actually
  books via Calendly. A page can and normally does render before its owner
  has a slot — that's the expected state, not a bug. No day/time shows on
  the calendar or in the modal until it does.
- **No approval gate.** Every row with a `booking_token` is live the moment
  it exists, matching that n8n already auto-sends the WhatsApp message.

---

## Hard constraints

**`reference/tag-leap.html` is the design source of truth.**
Port it. Do not redesign it. Keep the same markup, CSS, colours, spacing,
strings, and behaviour. If something looks improvable, leave it — the design
went through several rounds and the current state is deliberate.

Specifically preserve:
- Cluster-based lane layout for overlapping meetings
- Logical CSS properties (`inset-inline-start`, not `left`) — the page is RTL
- Orange `#E46625` used **only** on the recipient's slot and the CTA
- Other meetings render as neutral grey blocks labelled "Meeting" — never a
  name, company, or sector
- ~~English/Arabic toggle, `?lang=ar`, `dir` switching, Arabic font swap~~ —
  **suspended**, not removed. The real data pipeline has no Arabic fields
  (see "Data source"). `LangToggle.tsx` stays in the repo, unused, so this
  is a smaller job to restore once Arabic data exists again. Don't add new
  English-only assumptions that would make restoring it harder than it
  already is.
- The About/company section was deliberately removed. Do not add it back.

**Security rules — these are not preferences.**
- Look records up by `token` only. Never query on `host` or `name`.
- `host_slug` and `name_slug` come from the record, never from the URL.
  Mismatched URL segments → 301 to canonical, not an error.
- Unknown or expired token → 404. Never 403, never a "not found" that
  distinguishes a real token from a fake one.
- OG route returns the generic card for an unknown token.
- `Referrer-Policy: no-referrer` on the notes route, or the full private URL
  leaks to Calendly and LinkedIn in the `Referer` header.
- `noindex, nofollow` + `Disallow: /leap/` in robots.txt.
- `GOOGLE_PRIVATE_KEY` (the service-account credential) never reaches a
  client component or a commit.

**Data rules.**
- No invented meetings on the calendar. Every block is a real booking with a
  real `meeting_time` — an unbooked lead contributes nothing to the grid,
  named or anonymous, rather than showing a placeholder slot.
- No names, companies, or sectors on other people's slots.
- Photos are consented booth photos only. Empty photo falls back to a
  monogram — that path must always work. (No photo field exists in the
  current pipeline, so this is the permanent state for now, not a fallback.)
- Arabic strings in the reference file are drafts pending native review.
  Do not machine-translate new copy; leave a TODO instead. (Currently moot —
  see "Data source" — but the rule still applies the moment Arabic data
  exists again.)
- Never fabricate `meeting_summary` content, detail bullets, or a host for a
  row — if `booking_url` doesn't parse to a known host, that's a real gap to
  flag, not something to paper over with a guess that happens to render.

---

## Layout

```
tag-leap-notes/
├── CLAUDE.md
├── BUILD.md                          ← the four build passes
├── reference/
│   ├── tag-leap.html                 ← design source of truth
│   └── messages.md                   ← outreach copy, EN + AR
├── db/
│   ├── schema.sql                    ← superseded, kept for reference
│   └── SHEET_SETUP.md                ← current datastore setup
├── app/
│   ├── leap/[host]/[token]/[[...name]]/page.tsx
│   ├── leap/og/[token]/route.tsx
│   └── admin/page.tsx
├── lib/db.ts
├── public/fonts/                     ← Manrope + IBM Plex Sans Arabic (.ttf)
└── .env.local
```

## Environment

```
GOOGLE_SHEET_ID=
GOOGLE_SERVICE_ACCOUNT_EMAIL=
GOOGLE_PRIVATE_KEY=
ADMIN_PASSWORD=
NEXT_PUBLIC_SITE_URL=https://www.tagsolutionsltd.com
```

## URL shape

```
/leap/{host}/{token}/{name-slug}      canonical
/leap/{host}/{token}                  also valid — name is optional
```

`host` and `name-slug` are decorative. `token` is whatever n8n put in
`booking_token` for that row — this app doesn't generate tokens itself
(n8n's alphabet is lowercase+digits, not the mixed-case CSPRNG alphabet
BUILD.md's Pass 3 originally specified; that spec applied to a token
generator this app was going to own, which it no longer does).

## Reference

Brand: orange `#E46625`, charcoal `#4F4A45`, paper `#F5F3F1`
Calendly: https://calendly.com/contact-tagsolutionsltd/30min
Email: contact@tagsolutionsltd.com
Gohar LinkedIn: /in/gohar-naveed · Faizan: /in/faizanahmedabbas
Company: /company/tagsolutionsltd

**Outstanding:** Faizan's own WhatsApp number (currently points at Gohar's),
headshots for both hosts, native Arabic review of all strings.

