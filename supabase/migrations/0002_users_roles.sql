-- 앱 사용자 프로필 (Supabase Auth.users와 1:1)
-- hospital_id와 role을 JWT custom claim으로 노출해 RLS에서 사용

create type user_role as enum ('requester', 'acceptor');

create table public.users (
  id           uuid primary key references auth.users(id) on delete cascade,
  hospital_id  uuid not null references public.hospitals(id) on delete restrict,
  role         user_role not null,
  name         text not null,
  email        text not null unique,
  phone        text,
  created_at   timestamptz not null default now()
);

create index users_hospital_idx on public.users (hospital_id);

-- JWT custom claim 주입: auth.jwt()에서 hospital_id, role을 바로 사용 가능하게 함
-- SECURITY DEFINER로 postgres 권한 실행 → supabase_auth_admin이 public.users에
-- 직접 권한 없어도 조회 가능
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  claims     jsonb;
  profile    record;
begin
  select hospital_id, role
    into profile
    from public.users
   where id = (event ->> 'user_id')::uuid;

  claims := coalesce(event -> 'claims', '{}'::jsonb);

  if profile.hospital_id is not null then
    claims := jsonb_set(claims, '{hospital_id}', to_jsonb(profile.hospital_id::text));
    claims := jsonb_set(claims, '{app_role}',    to_jsonb(profile.role::text));
  end if;

  return jsonb_set(event, '{claims}', claims);
end;
$$;

grant execute on function public.custom_access_token_hook(jsonb)
  to supabase_auth_admin;

revoke execute on function public.custom_access_token_hook(jsonb)
  from authenticated, anon, public;
