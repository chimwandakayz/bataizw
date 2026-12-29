-- =========================================================================
-- BataiZW — Phase 1 Free-Tier Supabase PostgreSQL Schema
-- Independent Zimbabwean Community Safety & Recovery Platform
-- Admins: Kudzanai Chiuswa & Tendai Nyamana
-- NOTE: Review Row-Level Security (RLS) & POTRAZ Cap 12:07 / SI 155/2024
--       obligations before collecting real personal data in production.
-- =========================================================================

-- 1. User Profiles (supports OAuth/Email/WhatsApp OTP OR private alias-only)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  alias text unique,
  role text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  tier text not null default 'free' check (tier in ('free', 'knowledge_pass', 'plus', 'business_pro')),
  language text not null default 'en' check (language in ('en', 'sn', 'nd')),
  created_at timestamptz not null default now()
);

-- 2. Main Reports (9 Boxed Categories)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in (
    'cellphones','documents','property','stock','vehicles','missing','wanted','found','recovered'
  )),
  title text not null,
  masked_ref text,                -- Publicly visible masked value (e.g. IMEI ••••4821, ID 08-•••••• A 21)
  private_ref_hash text,          -- SHA-256 hash of full IMEI/ID for automatic smart matching without exposing raw data
  suburb text not null,
  description text not null,
  photo_url text,                 -- Clean EXIF-stripped image stored in Supabase Storage
  status text not null default 'pending' check (status in (
    'pending','published','WANTED','ARRESTED','DECEASED','matched','recovered','removed'
  )),
  official_source_ref text,       -- Required for WANTED / ARRESTED / DECEASED (e.g. RRB number)
  created_by uuid references public.profiles(id) on delete set null,
  approved_by_kudzanai boolean not null default false,
  approved_by_tendai boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Automatic Smart-Match Table (links police-sourced Found Property to Owner Reports)
create table if not exists public.smart_matches (
  id uuid primary key default gen_random_uuid(),
  lost_report_id uuid not null references public.reports(id) on delete cascade,
  found_report_id uuid not null references public.reports(id) on delete cascade,
  match_reason text not null,     -- e.g. 'IMEI hash match' or 'Masked ID hash match'
  confidence int check (confidence between 0 and 100),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Moderated Comments (public or private admin note)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  visibility text not null default 'public_pending' check (visibility in ('public_pending','public_approved','private_admin')),
  body text not null,
  created_at timestamptz not null default now()
);

-- 5. Anonymous Tip-Off Vault (NO user_id, NO email, NO IP logged)
create table if not exists public.anonymous_tips (
  id uuid primary key default gen_random_uuid(),
  tracking_code text unique not null, -- e.g. BTW-X9K2-M4P7
  category text not null,
  suburb text not null,
  details text not null,
  review_status text not null default 'Sealed — Pending Admin Review',
  admin_note text,
  created_at timestamptz not null default now()
);

-- 6. Emergency SOS Location Pins (opt-in, short TTL / resolvable)
create table if not exists public.sos_alerts (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  latitude double precision not null,
  longitude double precision not null,
  accuracy_m real,
  landmark_note text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 7. Pre-Theft Digital Asset Vault (Plus & Business Pro)
create table if not exists public.asset_vault (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  asset_name text not null,
  masked_serial text not null,
  serial_hash text,
  receipt_url text,
  created_at timestamptz not null default now()
);

-- =========================================================================
-- Enable Row-Level Security (RLS)
-- =========================================================================
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.smart_matches enable row level security;
alter table public.comments enable row level security;
alter table public.anonymous_tips enable row level security;
alter table public.sos_alerts enable row level security;
alter table public.asset_vault enable row level security;

-- Public read only for published / approved reports (sensitive Wanted badges require dual approval)
create policy "Public read approved reports"
  on public.reports for select
  using (
    status in ('published','matched','recovered')
    or (status in ('WANTED','ARRESTED','DECEASED') and approved_by_kudzanai and approved_by_tendai)
  );

-- Authenticated users can submit new pending reports
create policy "Users insert pending reports"
  on public.reports for insert
  with check (status = 'pending');

-- Anyone (including anonymous guests) can insert into Tip-Off Vault
create policy "Anonymous insert tips"
  on public.anonymous_tips for insert
  with check (true);

-- Owners manage only their own Pre-Theft Digital Asset Vault
create policy "Owner access asset vault"
  on public.asset_vault for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Public read approved comments only
create policy "Public read approved comments"
  on public.comments for select
  using (visibility = 'public_approved');