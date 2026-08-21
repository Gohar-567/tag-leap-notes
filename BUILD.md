# Build passes

Four passes. **Verify each one in a browser before starting the next.** One
long prompt produces something that runs and isn't what was designed.

---

## Before you start

```bash
mkdir tag-leap-notes && cd tag-leap-notes
git init
mkdir -p reference db public/fonts
# drop in: CLAUDE.md, BUILD.md, reference/tag-leap.html,
#          reference/messages.md, db/schema.sql, and og-route.tsx
echo ".env.local" >> .gitignore
claude
```

Set up the Google Sheet and service account per `db/SHEET_SETUP.md`, and paste
`GOOGLE_SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, and `GOOGLE_PRIVATE_KEY`
into `.env.local` first — pass 1 needs them.

Download `Manrope-SemiBold.ttf` and `IBMPlexSansArabic-SemiBold.ttf` from
Google Fonts into `public/fonts/`. The OG route needs them self-hosted; without
the Arabic file, Arabic names render as empty boxes.

---

## Pass 1 — data layer

> Scaffold a Next.js App Router project with TypeScript in this directory.
> Add `lib/db.ts` reading a Google Sheet via a service account, server-side
> only (see `db/SHEET_SETUP.md`). Then write a seed script that inserts the
> 31 calendar rows and 3 sample people from the `EVENTS` and `PEOPLE` objects
> in `reference/tag-leap.html` — same times, same days, same content, both
> languages. Don't build any UI yet.

**Verify:** open the sheet. 31 rows, 3 with tokens.

---

## Pass 2 — the page

> Port `reference/tag-leap.html` to a server component at
> `app/leap/[host]/[token]/[[...name]]/page.tsx`. Read `CLAUDE.md` first.
>
> This is a port, not a redesign. Keep the markup, CSS, colours, spacing, and
> strings exactly as they are. The only change: data comes from Supabase instead
> of the hardcoded `EVENTS`, `PEOPLE`, and `HOSTS` objects. Keep `T` (interface
> strings) and `HOSTS` as constants in the code.
>
> The language toggle stays client-side. Everything else renders on the server.

**Verify:** open the seeded link next to the original HTML file in two browser
tabs. They should be indistinguishable. Check the Arabic toggle, check a
resized window at 375px wide, check that overlapping meetings still sit side
by side.

---

## Pass 3 — routing, security, OG

> Add to the notes route:
> - Look the record up by `token` only. 404 on unknown, expired, or non-approved.
> - Redirect 301 to canonical if `host` or `name` segments don't match the record.
> - Call the `mark_viewed` RPC on render.
> - `Referrer-Policy: no-referrer` and `X-Robots-Tag: noindex` response headers.
>
> Add `app/leap/og/[token]/route.tsx` from the provided `og-route.tsx`, wired to
> the real fonts in `public/fonts/`. Set `og:image` on the notes page to point at it.
>
> Add `public/robots.txt` disallowing `/leap/`.
>
> Add a token generator in `lib/token.ts`: nanoid, 16 chars, alphabet
> `23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz`.

**Verify:** edit `gohar` to `faizan` in a real URL — it should redirect back,
not serve Faizan's Calendly. Try a made-up token — 404. Then paste a real link
into a WhatsApp chat with yourself and confirm the card renders with the name.

---

## Pass 4 — admin

> Add `app/admin/page.tsx` behind a single password check against
> `ADMIN_PASSWORD` (a cookie is fine — this is two people for four days).
>
> Two views:
> - **List:** all meetings, newest first, showing status and whether viewed.
> - **Edit:** a form for one meeting — name, org, one-line note, four detail
>   bullets, each in English and Arabic side by side. Photo URL. Host picker.
>   Day and time. Save as draft, or approve.
>
> On approve, generate the token if absent and show the full canonical URL with
> a copy button, plus the WhatsApp message from `reference/messages.md` with the
> name and link filled in, also copyable.

**Verify:** create a meeting from scratch, approve it, copy the message, send it
to yourself, open it on your phone.

---

## Then

Freeze the code on 25 August. Replace the seeded sample rows with your real
bookings. Practise the capture routine ten times — conversation, step aside,
type four bullets, submit — until it's automatic.

Remaining gaps to close before launch: Faizan's WhatsApp number, headshots for
both hosts, and a native Arabic speaker reading every string in the file.
