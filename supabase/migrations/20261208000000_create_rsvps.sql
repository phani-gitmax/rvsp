-- DEEP ELEVATE 2026: RSVP storage
--
-- Guests never talk to the database directly. The Next.js server calls the
-- functions below with the service-role key. Row Level Security is enabled
-- with no policies, and table and function privileges are revoked from the
-- public roles, so the anon/authenticated keys can neither read nor write.

begin;

-- ---------------------------------------------------------------------------
-- RSVPs
-- ---------------------------------------------------------------------------

create table if not exists public.rsvps (
  id                  uuid        primary key default gen_random_uuid(),
  event_slug          text        not null default 'elevate-2026',
  full_name           text        not null,
  email               text        not null,
  phone               text        not null,
  guest_count         integer     not null,
  consent_given       boolean     not null,
  consent_recorded_at timestamptz not null default now(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint rsvps_event_slug_format
    check (event_slug ~ '^[a-z0-9-]{1,64}$'),
  constraint rsvps_full_name_length
    check (char_length(full_name) between 2 and 100 and full_name = btrim(full_name)),
  constraint rsvps_email_format
    check (
      char_length(email) between 3 and 254
      and email = lower(btrim(email))
      and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    ),
  constraint rsvps_phone_e164
    check (phone ~ '^\+[1-9][0-9]{6,14}$'),
  constraint rsvps_guest_count_positive
    check (guest_count between 1 and 100),
  constraint rsvps_consent_required
    check (consent_given)
);

comment on table public.rsvps is
  'Guest RSVPs. Private: written only by the server through public.create_rsvp().';

-- One RSVP per email address per event, regardless of letter case.
create unique index if not exists rsvps_event_email_unique
  on public.rsvps (event_slug, lower(email));

-- Listing/exporting RSVPs for an event in order of arrival.
create index if not exists rsvps_event_created_at_idx
  on public.rsvps (event_slug, created_at desc);

-- Keep updated_at current on any edit made from the dashboard.
create or replace function public.rsvps_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists rsvps_set_updated_at on public.rsvps;
create trigger rsvps_set_updated_at
  before update on public.rsvps
  for each row execute function public.rsvps_set_updated_at();

alter table public.rsvps enable row level security;
alter table public.rsvps force row level security;
-- No policies are created on purpose: with RLS on, anon and authenticated get nothing.

revoke all on table public.rsvps from public, anon, authenticated;
grant select, insert, update, delete on table public.rsvps to service_role;

-- ---------------------------------------------------------------------------
-- Atomic insert used by the server
-- Returns 'created', 'duplicate' or 'capacity'. Never returns guest details.
-- ---------------------------------------------------------------------------

create or replace function public.create_rsvp(
  p_event_slug          text,
  p_full_name           text,
  p_email               text,
  p_phone               text,
  p_guest_count         integer,
  p_consent_recorded_at timestamptz,
  p_max_total_guests    integer default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_total bigint;
begin
  if p_max_total_guests is not null then
    -- Serialise inserts for this event so two guests cannot both take the last places.
    perform pg_advisory_xact_lock(hashtextextended('rsvps:' || p_event_slug, 0));

    if exists (
      select 1 from public.rsvps
      where event_slug = p_event_slug and lower(email) = lower(btrim(p_email))
    ) then
      return 'duplicate';
    end if;

    select coalesce(sum(guest_count), 0) into v_total
    from public.rsvps
    where event_slug = p_event_slug;

    if v_total + p_guest_count > p_max_total_guests then
      return 'capacity';
    end if;
  end if;

  insert into public.rsvps (
    event_slug, full_name, email, phone, guest_count, consent_given, consent_recorded_at
  ) values (
    p_event_slug, p_full_name, lower(btrim(p_email)), p_phone, p_guest_count, true, p_consent_recorded_at
  );

  return 'created';
exception
  when unique_violation then
    return 'duplicate';
end;
$$;

revoke all on function public.create_rsvp(text, text, text, text, integer, timestamptz, integer)
  from public, anon, authenticated;
grant execute on function public.create_rsvp(text, text, text, text, integer, timestamptz, integer)
  to service_role;

-- ---------------------------------------------------------------------------
-- Rate limiting shared by every server instance (safe for serverless)
-- Keys are HMAC hashes made by the server. Raw IP addresses are never stored.
-- ---------------------------------------------------------------------------

create table if not exists public.rsvp_rate_limits (
  key          text        not null check (char_length(key) between 1 and 128),
  window_start timestamptz not null,
  hits         integer     not null default 0,
  primary key (key, window_start)
);

create index if not exists rsvp_rate_limits_window_idx
  on public.rsvp_rate_limits (window_start);

alter table public.rsvp_rate_limits enable row level security;
alter table public.rsvp_rate_limits force row level security;
revoke all on table public.rsvp_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.rsvp_rate_limits to service_role;

-- Records one attempt and returns true while the key is within p_max_hits
-- for the current fixed window of p_window_seconds.
create or replace function public.rsvp_rate_limit_hit(
  p_key            text,
  p_window_seconds integer,
  p_max_hits       integer
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_window timestamptz;
  v_hits   integer;
begin
  v_window := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );

  insert into public.rsvp_rate_limits as r (key, window_start, hits)
  values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- Occasional housekeeping so the table stays small.
  if random() < 0.02 then
    delete from public.rsvp_rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_max_hits;
end;
$$;

revoke all on function public.rsvp_rate_limit_hit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.rsvp_rate_limit_hit(text, integer, integer)
  to service_role;

commit;
