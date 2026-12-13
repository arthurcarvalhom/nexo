begin;

do $$
declare
  admin_profile_id uuid;
begin
  select id
  into admin_profile_id
  from public.profiles
  where username = 'arthur';

  if admin_profile_id is null then
    raise exception 'The requested administrator profile was not found';
  end if;

  insert into public.admin_users (user_id)
  values (admin_profile_id)
  on conflict (user_id) do nothing;
end;
$$;

commit;
