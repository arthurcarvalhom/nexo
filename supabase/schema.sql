begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text,
  bio text,
  avatar_url text,
  banner_url text,
  theme text not null default 'light',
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

alter table public.profiles
  add column if not exists banner_url text,
  add column if not exists theme text not null default 'light';
alter table public.profiles
  drop constraint if exists profiles_username_format,
  drop constraint if exists profiles_display_name_length,
  drop constraint if exists profiles_bio_length,
  drop constraint if exists profiles_avatar_url,
  drop constraint if exists profiles_banner_url,
  drop constraint if exists profiles_theme;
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
  using (true);

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Users delete their own profile" on public.profiles;
create policy "Users delete their own profile"
  on public.profiles for delete
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Active links are publicly readable" on public.links;
create policy "Active links are publicly readable"
  on public.links for select
  to anon, authenticated
  using (is_active or (select auth.uid()) = user_id);

drop policy if exists "Users create their own links" on public.links;
create policy "Users create their own links"
  on public.links for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own links" on public.links;
create policy "Users update their own links"
  on public.links for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own links" on public.links;
create policy "Users delete their own links"
  on public.links for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.profiles from anon, authenticated;
grant select (id, username, display_name, bio, avatar_url, banner_url, theme, created_at, updated_at)
  on public.profiles to anon, authenticated;
grant insert (id, username, display_name, bio, avatar_url, banner_url, theme, updated_at)
  on public.profiles to authenticated;
grant update (username, display_name, bio, avatar_url, banner_url, theme, updated_at)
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
  1572864,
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
  );

drop policy if exists "Users upload their own avatar files" on storage.objects;
create policy "Users upload their own avatar files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users update their own avatar files" on storage.objects;
create policy "Users update their own avatar files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users delete their own avatar files" on storage.objects;
create policy "Users delete their own avatar files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users read their own profile banner files" on storage.objects;
create policy "Users read their own profile banner files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users upload their own profile banner files" on storage.objects;
create policy "Users upload their own profile banner files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users update their own profile banner files" on storage.objects;
create policy "Users update their own profile banner files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

drop policy if exists "Users delete their own profile banner files" on storage.objects;
create policy "Users delete their own profile banner files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'profile-banners'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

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
