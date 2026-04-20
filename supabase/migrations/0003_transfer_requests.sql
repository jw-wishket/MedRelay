-- 회송 요청 + 후보 응답 + 알림
-- Phase 0 MVP 핵심 도메인

create type adl_level          as enum ('independent', 'partial', 'total');
create type transfer_status    as enum ('pending', 'viewed', 'accepted', 'rejected', 'completed', 'cancelled');
create type candidate_response as enum ('pending', 'accepted', 'rejected');

create table public.transfer_requests (
  id                       uuid primary key default gen_random_uuid(),
  requester_hospital_id    uuid not null references public.hospitals(id),
  requester_user_id        uuid not null references public.users(id),
  status                   transfer_status not null default 'pending',

  -- 환자 최소 8필드 (환자 식별자 절대 저장 금지)
  age_group                text not null,
  gender                   text not null,
  primary_diagnosis        text not null,
  adl_level                adl_level not null,
  oxygen_required          boolean not null default false,
  infection_status         text not null default 'none',
  preferred_region         text not null,
  notes                    text,

  accepted_by_hospital_id  uuid references public.hospitals(id),
  accepted_at              timestamptz,
  completed_at             timestamptz,
  cancelled_at             timestamptz,
  created_at               timestamptz not null default now()
);

comment on table public.transfer_requests is
  '회송 요청 (이름·주민번호·차트번호 등 환자 식별자 저장 금지)';

create index transfer_requests_requester_idx
  on public.transfer_requests (requester_hospital_id, created_at desc);
create index transfer_requests_status_idx
  on public.transfer_requests (status);

create table public.transfer_candidates (
  id                   uuid primary key default gen_random_uuid(),
  request_id           uuid not null references public.transfer_requests(id) on delete cascade,
  partner_hospital_id  uuid not null references public.hospitals(id),
  response             candidate_response not null default 'pending',
  responded_at         timestamptz,
  response_note        text,
  created_at           timestamptz not null default now(),
  unique (request_id, partner_hospital_id)
);

create index transfer_candidates_partner_idx
  on public.transfer_candidates (partner_hospital_id, response);
create index transfer_candidates_request_idx
  on public.transfer_candidates (request_id);

create table public.notifications (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null references public.users(id) on delete cascade,
  type      text not null,
  payload   jsonb not null default '{}'::jsonb,
  read_at   timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_unread_idx
  on public.notifications (user_id, read_at, created_at desc);

-- 웹 푸시 구독 정보 (VAPID)
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx
  on public.push_subscriptions (user_id);
