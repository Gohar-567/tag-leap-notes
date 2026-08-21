-- TAG Solutions · LEAP follow-up links
-- Supabase / Postgres.
--
-- SUPERSEDED — the datastore moved to Google Sheets. See db/SHEET_SETUP.md
-- for the current setup. Kept here as the reference for the field list and
-- constraints the Sheets version still honours in spirit (not enforced by
-- the database anymore, since there is no database).

create extension if not exists pgcrypto;

create table meetings (
  id           uuid primary key default gen_random_uuid(),

  -- token is NULL for calendar-only rows (the anonymous "Meeting" blocks).
  -- Rows with a token have a notes page. Unique index below tolerates NULLs.
  token        text unique,

  host_slug    text not null check (host_slug in ('gohar','faizan')),
  name_slug    text,                        -- decorative URL tail, e.g. ahmed-al-rashid

  -- person
  name_en      text,
  name_ar      text,
  org_en       text,
  org_ar       text,
  photo_url    text,                        -- consented booth photo

  -- notes
  note_en      text,                        -- the one line
  note_ar      text,
  details_en   text[] not null default '{}',
  details_ar   text[] not null default '{}',

  -- position on the calendar
  day          smallint not null check (day between 0 and 3),   -- 0 = Mon 31 Aug
  start_time   time not null,
  end_time     time not null,

  -- lifecycle
  status       text not null default 'draft'
               check (status in ('draft','approved','archived')),
  viewed_at    timestamptz,                 -- first open
  view_count   int not null default 0,
  expires_at   timestamptz not null default (now() + interval '60 days'),
  created_at   timestamptz not null default now(),

  -- a row with a token must carry the minimum a page needs
  constraint page_rows_complete check (
    token is null or (name_en is not null and note_en is not null and name_slug is not null)
  )
);

create index meetings_day_start_idx on meetings (day, start_time);
create index meetings_status_idx    on meetings (status);

-- No public access. The Next.js server queries with the service role key only.
alter table meetings enable row level security;

-- Bump the view counter on first open (call from the server, not the browser).
create or replace function mark_viewed(p_token text)
returns void language sql as $$
  update meetings
     set viewed_at = coalesce(viewed_at, now()),
         view_count = view_count + 1
   where token = p_token;
$$;
