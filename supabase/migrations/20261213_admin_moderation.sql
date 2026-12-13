begin;

alter table public.profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspension_reason text,
  add column if not exists suspended_at timestamptz;

alter table public.profiles
  drop constraint if exists profiles_suspension_reason_length;
alter table public.profiles
  add constraint profiles_suspension_reason_length check (
    suspension_reason is null or char_length(suspension_reason) <= 500
  );

create index if not exists profiles_suspended_created_idx
  on public.profiles (is_suspended, created_at desc);

create table if not exists public.admin_users (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users (id) on delete set null,
  target_user_id uuid references auth.users (id) on delete set null,
  target_link_id uuid references public.links (id) on delete set null,
  action text not null check (
    action in ('account_suspended', 'account_reactivated', 'link_hidden', 'link_activated')
  ),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_users, public.admin_audit_log from anon, authenticated;

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

create or replace function public.is_account_suspended()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select is_suspended
      from public.profiles
      where id = (select auth.uid())
    ),
    false
  );
$$;

create or replace function public.is_profile_suspended(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select is_suspended
      from public.profiles
      where id = p_user_id
    ),
    true
  );
$$;

create or replace function public.admin_list_accounts()
returns table (
  user_id uuid,
  username text,
  display_name text,
  created_at timestamptz,
  is_admin boolean,
  is_suspended boolean,
  suspension_reason text,
  link_count bigint,
  links jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_current_user_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    p.username,
    p.display_name,
    p.created_at,
    exists (
      select 1
      from public.admin_users au
      where au.user_id = p.id
    ),
    p.is_suspended,
    p.suspension_reason,
    count(l.id),
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', l.id,
          'title', l.title,
          'url', l.url,
          'description', l.description,
          'is_active', l.is_active,
          'position', l.position
        )
        order by l.position, l.created_at
      ) filter (where l.id is not null),
      '[]'::jsonb
    )
  from public.profiles p
  left join public.links l on l.user_id = p.id
  group by p.id
  order by p.created_at desc;
end;
$$;

create or replace function public.admin_set_account_suspended(
  p_user_id uuid,
  p_suspend boolean,
  p_reason text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_username text;
  normalized_reason text;
begin
  if not public.is_current_user_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_user_id is null or p_suspend is null then
    raise exception 'Invalid moderation request' using errcode = '22023';
  end if;
  if p_suspend and p_user_id = (select auth.uid()) then
    raise exception 'Administrators cannot suspend their own account' using errcode = '22023';
  end if;
  if p_suspend and exists (
    select 1 from public.admin_users where user_id = p_user_id
  ) then
    raise exception 'Administrator accounts cannot be suspended' using errcode = '22023';
  end if;

  normalized_reason := nullif(btrim(coalesce(p_reason, '')), '');
  if p_suspend and normalized_reason is null then
    raise exception 'A suspension reason is required' using errcode = '22023';
  end if;
  if char_length(coalesce(normalized_reason, '')) > 500 then
    raise exception 'The suspension reason is too long' using errcode = '22023';
  end if;

  update public.profiles
  set
    is_suspended = p_suspend,
    suspension_reason = case when p_suspend then normalized_reason else null end,
    suspended_at = case when p_suspend then now() else null end,
    updated_at = now()
  where id = p_user_id
  returning profiles.username into target_username;

  if target_username is null then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;

  insert into public.admin_audit_log (
    actor_user_id,
    target_user_id,
    action,
    details
  )
  values (
    (select auth.uid()),
    p_user_id,
    case when p_suspend then 'account_suspended' else 'account_reactivated' end,
    case when p_suspend then jsonb_build_object('reason', normalized_reason) else '{}'::jsonb end
  );

  return target_username;
end;
$$;

create or replace function public.admin_set_link_active(
  p_link_id uuid,
  p_active boolean
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_user_id uuid;
  target_username text;
begin
  if not public.is_current_user_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_link_id is null or p_active is null then
    raise exception 'Invalid moderation request' using errcode = '22023';
  end if;

  update public.links
  set is_active = p_active, updated_at = now()
  where id = p_link_id
  returning user_id into target_user_id;

  if target_user_id is null then
    raise exception 'Link not found' using errcode = 'P0002';
  end if;

  select p.username
  into target_username
  from public.profiles p
  where p.id = target_user_id;

  insert into public.admin_audit_log (
    actor_user_id,
    target_user_id,
    target_link_id,
    action
  )
  values (
    (select auth.uid()),
    target_user_id,
    p_link_id,
    case when p_active then 'link_activated' else 'link_hidden' end
  );

  return target_username;
end;
$$;

revoke all on function public.is_current_user_admin() from public;
revoke all on function public.is_account_suspended() from public;
revoke all on function public.is_profile_suspended(uuid) from public;
revoke all on function public.admin_list_accounts() from public, anon;
revoke all on function public.admin_set_account_suspended(uuid, boolean, text) from public, anon;
revoke all on function public.admin_set_link_active(uuid, boolean) from public, anon;
grant execute on function public.is_current_user_admin() to anon, authenticated;
grant execute on function public.is_account_suspended() to authenticated;
grant execute on function public.is_profile_suspended(uuid) to anon, authenticated;
grant execute on function public.admin_list_accounts() to authenticated;
grant execute on function public.admin_set_account_suspended(uuid, boolean, text) to authenticated;
grant execute on function public.admin_set_link_active(uuid, boolean) to authenticated;

drop policy if exists "Public profiles are readable" on public.profiles;
create policy "Public profiles are readable"
  on public.profiles for select
  to anon, authenticated
  using (not is_suspended or (select auth.uid()) = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id and not is_suspended)
  with check ((select auth.uid()) = id and not is_suspended);

drop policy if exists "Users delete their own profile" on public.profiles;
create policy "Users delete their own profile"
  on public.profiles for delete
  to authenticated
  using ((select auth.uid()) = id and not is_suspended);

drop policy if exists "Active links are publicly readable" on public.links;
create policy "Active links are publicly readable"
  on public.links for select
  to anon, authenticated
  using (
    (is_active and not public.is_profile_suspended(user_id))
    or (select auth.uid()) = user_id
  );

drop policy if exists "Users create their own links" on public.links;
create policy "Users create their own links"
  on public.links for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and not public.is_account_suspended()
  );

drop policy if exists "Users update their own links" on public.links;
create policy "Users update their own links"
  on public.links for update
  to authenticated
  using ((select auth.uid()) = user_id and not public.is_account_suspended())
  with check ((select auth.uid()) = user_id and not public.is_account_suspended());

drop policy if exists "Users delete their own links" on public.links;
create policy "Users delete their own links"
  on public.links for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    and not public.is_account_suspended()
  );

revoke select (theme) on public.profiles from anon;
grant select (theme) on public.profiles to authenticated;

drop policy if exists "Users upload their own avatar files" on storage.objects;
create policy "Users upload their own avatar files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  );

drop policy if exists "Users update their own avatar files" on storage.objects;
create policy "Users update their own avatar files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  );

drop policy if exists "Users upload their own profile banner files" on storage.objects;
create policy "Users upload their own profile banner files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  );

drop policy if exists "Users update their own profile banner files" on storage.objects;
create policy "Users update their own profile banner files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  )
  with check (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  );

commit;
