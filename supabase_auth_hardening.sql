-- BataiZW authentication and RLS hardening
-- Apply after the base bataizw_schema.sql in Supabase SQL Editor.
-- This migration never grants client access to privileged roles or private data.

create or replace function public.handle_new_bataizw_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  safe_name text;
begin
  safe_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, new.phone, 'member'), '@', 1), ''),
    'BataiZW Member'
  );
  insert into public.profiles (id, display_name, language)
  values (new.id, left(safe_name, 60), 'en')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_bataizw_auth_user_created on auth.users;
create trigger on_bataizw_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_bataizw_user();

-- Profiles: users may read only their own profile. No client-side role/tier
-- changes are permitted; privileged changes must use a trusted admin process.
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

drop policy if exists "Users update own profile" on public.profiles;
-- Deliberately no UPDATE policy: prevent self-promotion to moderator/admin.

-- Replace the original broad insert policy with an ownership-bound policy.
drop policy if exists "Users insert pending reports" on public.reports;
create policy "Authenticated users insert own pending reports"
  on public.reports for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'pending'
    and approved_by_kudzanai = false
    and approved_by_tendai = false
  );

-- A user may read their own pending reports; public read policy remains
-- limited to approved/public statuses from the base schema.
drop policy if exists "Users read own reports" on public.reports;
create policy "Users read own reports"
  on public.reports for select
  to authenticated
  using (created_by = (select auth.uid()));

-- Comments: authenticated users can submit only pending public comments
-- against an existing report. Moderation changes remain server/admin-only.
drop policy if exists "Users insert pending comments" on public.comments;
create policy "Users insert pending comments"
  on public.comments for insert
  to authenticated
  with check (
    author_id = (select auth.uid())
    and visibility = 'public_pending'
    and length(trim(body)) between 1 and 2000
  );

-- SOS: users can create and read their own alerts; no client may impersonate
-- another reporter. Deactivation/retention should be handled by trusted jobs.
drop policy if exists "Users insert own SOS alerts" on public.sos_alerts;
create policy "Users insert own SOS alerts"
  on public.sos_alerts for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));

drop policy if exists "Users read own SOS alerts" on public.sos_alerts;
create policy "Users read own SOS alerts"
  on public.sos_alerts for select
  to authenticated
  using (reporter_id = (select auth.uid()));

-- Smart-match records contain sensitive relationship data: no public access.
drop policy if exists "Users read own smart matches" on public.smart_matches;
create policy "Users read own smart matches"
  on public.smart_matches for select
  to authenticated
  using (
    exists (
      select 1 from public.reports r
      where r.id in (lost_report_id, found_report_id)
        and r.created_by = (select auth.uid())
    )
  );

-- Anonymous tips remain insert-only. Do not add a public SELECT policy.
