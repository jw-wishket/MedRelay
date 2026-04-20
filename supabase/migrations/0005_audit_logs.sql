-- 감사 로그: 민감정보 접근 추적
-- 앱 레이어에서 request 조회/수용/거절 시 INSERT만 허용, UPDATE/DELETE 금지

create table public.audit_logs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.users(id),
  hospital_id  uuid not null references public.hospitals(id),
  action       text not null,         -- 예: 'request.view', 'request.accept', 'request.reject'
  target_type  text not null,         -- 예: 'transfer_request'
  target_id    uuid,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index audit_logs_hospital_created_idx
  on public.audit_logs (hospital_id, created_at desc);
create index audit_logs_target_idx
  on public.audit_logs (target_type, target_id);

alter table public.audit_logs enable row level security;

-- 본인 병원 로그만 SELECT (조직 내 투명성)
create policy audit_logs_select_own_hospital
  on public.audit_logs for select
  to authenticated
  using (hospital_id = public.current_hospital_id());

-- INSERT는 본인 병원 + 본인 user_id 한정
create policy audit_logs_insert_self
  on public.audit_logs for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and hospital_id = public.current_hospital_id()
  );
