# TAG Solutions — LEAP follow-up links

Personalised post-meeting pages for LEAP Riyadh, 31 Aug – 3 Sep 2026.

Two people attend: **Gohar Naveed** (Founder) and **Faizan Ahmed Abbas**
(VP of Business Growth). They are attending, not exhibiting — no booth.

After each conversation they write four bullets of notes. The prospect gets a
WhatsApp message that evening with a private link showing those notes, a
Book a call CTA, and the shared LEAP calendar behind the modal. Every other
meeting on that calendar is anonymous; only the recipient's own slot is named.

**Launch date is 31 August. It is not moving.** Prefer shipping the simple
version over building the complete one.

---

## Stack

- Next.js (App Router) on Vercel
- Google Sheets — server-side access only, via a Google service account
  (see `db/SHEET_SETUP.md`). Was Supabase/Postgres through Pass 2; switched
  because two people editing rows directly in a spreadsheet removes the need
  to build Pass 4's admin form at all. Trade-off: no atomic view-count
  increment, no unique-token enforcement — acceptable for two people over
  four days, not a general-purpose choice.
- No CMS, no auth library. Admin is either a shared spreadsheet, or — if
  Pass 4 ends up built anyway — one password-protected route.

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
- English/Arabic toggle, `?lang=ar`, `dir` switching, Arabic font swap
- The About/company section was deliberately removed. Do not add it back.

**Security rules — these are not preferences.**
- Look records up by `token` only. Never query on `host` or `name`.
- `host_slug` and `name_slug` come from the record, never from the URL.
  Mismatched URL segments → 301 to canonical, not an error.
- Unknown or expired token → 404. Never 403, never a "not found" that
  distinguishes a real token from a fake one.
- OG route returns the generic card for unknown/unapproved tokens.
- `Referrer-Policy: no-referrer` on the notes route, or the full private URL
  leaks to Calendly and LinkedIn in the `Referer` header.
- `noindex, nofollow` + `Disallow: /leap/` in robots.txt.
- `GOOGLE_PRIVATE_KEY` (the service-account credential) never reaches a
  client component or a commit.

**Data rules.**
- No invented meetings on the calendar. Every block is a real booking.
- No names, companies, or sectors on other people's slots.
- Photos are consented booth photos only. Empty `photo_url` falls back to a
  monogram — that path must always work.
- Arabic strings in the reference file are drafts pending native review.
  Do not machine-translate new copy; leave a TODO instead.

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
│   ├── SHEET_SETUP.md                ← current datastore setup
│   └── seed.mjs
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

`host` and `name-slug` are decorative. `token` is 16 chars from a CSPRNG,
alphabet excludes `0 O l I`.

## Reference

Brand: orange `#E46625`, charcoal `#4F4A45`, paper `#F5F3F1`
Calendly: https://calendly.com/contact-tagsolutionsltd/30min
Email: contact@tagsolutionsltd.com
Gohar LinkedIn: /in/gohar-naveed · Faizan: /in/faizanahmedabbas
Company: /company/tagsolutionsltd

**Outstanding:** Faizan's own WhatsApp number (currently points at Gohar's),
headshots for both hosts, native Arabic review of all strings.

