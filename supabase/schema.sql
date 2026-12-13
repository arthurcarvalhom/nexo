begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text,
  bio text,
  avatar_url text,
  banner_url text,
  theme text not null default 'light',
  is_suspended boolean not null default false,
  suspension_reason text,
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (
    username = lower(username)
    and char_length(username) between 3 and 30
    and username ~ '^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])?$'
    and username not in (
      'admin', 'api', 'auth', 'dashboard', 'favicon.ico', 'help', 'login',
      'logout', 'pricing', 'privacy', 'signup', 'settings', 'support', 'terms', 'www'
    )
  ),
  constraint profiles_display_name_length check (
    display_name is null or char_length(display_name) <= 80
  ),
  constraint profiles_bio_length check (bio is null or char_length(bio) <= 160),
  constraint profiles_avatar_url check (
    avatar_url is null or (
      char_length(avatar_url) <= 2048
      and avatar_url ~* '^https?://[^[:space:]]+$'
    )
  ),
  constraint profiles_banner_url check (
    banner_url is null or (
      char_length(banner_url) <= 2048
      and banner_url ~* '^https?://[^[:space:]]+$'
    )
  ),
  constraint profiles_theme check (
    theme in ('light', 'dark')
  )
);

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  url text not null,
  description text,
  is_active boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint links_title_length check (char_length(btrim(title)) between 1 and 100),
  constraint links_url check (
    char_length(url) <= 2048
    and url ~* '^https?://[^[:space:]]+$'
  ),
  constraint links_description_length check (
    description is null or char_length(description) <= 160
  ),
  constraint links_position_nonnegative check (position between 0 and 10000)
);

create index if not exists links_user_position_idx
  on public.links (user_id, position, created_at);
create index if not exists links_active_user_idx
  on public.links (user_id, position)
  where is_active = true;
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

alter table public.profiles
  add column if not exists banner_url text,
  add column if not exists theme text not null default 'light',
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspension_reason text,
  add column if not exists suspended_at timestamptz;
alter table public.profiles
  drop constraint if exists profiles_username_format,
  drop constraint if exists profiles_display_name_length,
  drop constraint if exists profiles_bio_length,
  drop constraint if exists profiles_avatar_url,
  drop constraint if exists profiles_banner_url,
  drop constraint if exists profiles_theme,
  drop constraint if exists profiles_suspension_reason_length;
alter table public.profiles
  add constraint profiles_username_format check (
    username = lower(username)
    and char_length(username) between 3 and 30
    and username ~ '^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])?$'
    and username not in (
      'admin', 'api', 'auth', 'dashboard', 'favicon.ico', 'help', 'login',
      'logout', 'pricing', 'privacy', 'signup', 'settings', 'support', 'terms', 'www'
    )
  ),
  add constraint profiles_display_name_length check (
    display_name is null or char_length(display_name) <= 80
  ),
  add constraint profiles_bio_length check (
    bio is null or char_length(bio) <= 160
  ),
  add constraint profiles_avatar_url check (
    avatar_url is null or (
      char_length(avatar_url) <= 2048
      and avatar_url ~* '^https?://[^[:space:]]+$'
    )
  ),
  add constraint profiles_banner_url check (
    banner_url is null or (
      char_length(banner_url) <= 2048
      and banner_url ~* '^https?://[^[:space:]]+$'
    )
  ),
  add constraint profiles_theme check (
    theme in ('light', 'dark')
  ),
  add constraint profiles_suspension_reason_length check (
    suspension_reason is null or char_length(suspension_reason) <= 500
  );

alter table public.links
  drop constraint if exists links_title_length,
  drop constraint if exists links_url,
  drop constraint if exists links_description_length,
  drop constraint if exists links_position_nonnegative;
alter table public.links
  add constraint links_title_length check (
    char_length(btrim(title)) between 1 and 100
  ),
  add constraint links_url check (
    char_length(url) <= 2048
    and url ~* '^https?://[^[:space:]]+$'
  ),
  add constraint links_description_length check (
    description is null or char_length(description) <= 160
  ),
  add constraint links_position_nonnegative check (position between 0 and 10000);

alter table public.profiles enable row level security;
alter table public.links enable row level security;

drop policy if exists "Public profiles are readable" on public.profiles;
create policy "Public profiles are readable"
  on public.profiles for select
  to anon, authenticated
  using (not is_suspended or (select auth.uid()) = id);

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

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

revoke all on public.profiles from anon, authenticated;
revoke select (theme) on public.profiles from anon;
grant select (id, username, display_name, bio, avatar_url, banner_url, created_at, updated_at)
  on public.profiles to anon, authenticated;
grant select (theme) on public.profiles to authenticated;
grant insert (id, username, display_name, bio, avatar_url, banner_url, theme, updated_at)
  on public.profiles to authenticated;
grant update (display_name, bio, avatar_url, banner_url, theme, updated_at)
  on public.profiles to authenticated;
grant delete on public.profiles to authenticated;

revoke all on public.links from anon, authenticated;
grant select (id, user_id, title, url, description, is_active, position, created_at, updated_at)
  on public.links to anon, authenticated;
grant insert (user_id, title, url, description, is_active, position)
  on public.links to authenticated;
grant update (title, url, description, is_active, position, updated_at)
  on public.links to authenticated;
grant delete on public.links to authenticated;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'avatars',
  'avatars',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'profile-banners',
  'profile-banners',
  true,
  3145728,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users read their own avatar files" on storage.objects;
create policy "Users read their own avatar files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  );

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

drop policy if exists "Users delete their own avatar files" on storage.objects;
create policy "Users delete their own avatar files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  );

drop policy if exists "Users read their own profile banner files" on storage.objects;
create policy "Users read their own profile banner files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'profile-banners'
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

drop policy if exists "Users delete their own profile banner files" on storage.objects;
create policy "Users delete their own profile banner files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and not public.is_account_suspended()
  );

-- Subscriptions & Plans
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'plus', 'pro', 'business')),
  status text not null default 'active' check (status in ('active', 'canceled', 'past_due')),
  provider text,
  provider_customer_id text,
  provider_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

drop policy if exists "Users read their own subscription" on public.subscriptions;
create policy "Users read their own subscription"
  on public.subscriptions for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.subscriptions to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
begin
  requested_username := lower(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')));

  if char_length(requested_username) < 3
    or char_length(requested_username) > 30
    or requested_username !~ '^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])?$'
    or requested_username in (
      'admin', 'api', 'auth', 'dashboard', 'favicon.ico', 'help', 'login',
      'logout', 'pricing', 'privacy', 'signup', 'settings', 'support', 'terms', 'www'
    )
  then
    raise exception 'Invalid username';
  end if;

  insert into public.profiles (id, username)
  values (new.id, requested_username);
  return new;
end;
$$;

drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

commit;
