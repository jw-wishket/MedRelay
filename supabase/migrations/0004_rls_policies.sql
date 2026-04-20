-- Row Level Security 정책
-- 원칙:
--   1. 모든 도메인 테이블에 RLS 활성화
--   2. JWT custom claim (hospital_id, app_role) 기반 행 필터
--   3. transfer_requests는 요청자 병원 OR 후보로 지정된 협력병원만 SELECT 가능

-- ========== 헬퍼 함수 ==========
create or replace function public.current_hospital_id()
returns uuid
language sql
stable
as $$
  select nullif(auth.jwt() ->> 'hospital_id', '')::uuid
$$;

create or replace function public.current_app_role()
returns text
language sql
stable
as $$
  select auth.jwt() ->> 'app_role'
$$;

-- ========== hospitals ==========
alter table public.hospitals enable row level security;

-- 인증된 사용자는 모든 병원 이름 조회 가능 (파트너 선택 UI에서 필요).
-- 민감 컬럼(available_beds 등)은 앱 레이어에서 노출 제어.
create policy hospitals_select_authenticated
  on public.hospitals for select
  to authenticated
  using (true);

-- 본인 병원만 UPDATE (병상 수 갱신)
create policy hospitals_update_own
  on public.hospitals for update
  to authenticated
  using (id = public.current_hospital_id())
  with check (id = public.current_hospital_id());

-- ========== hospital_partnerships ==========
alter table public.hospital_partnerships enable row level security;

-- 파트너십의 어느 한쪽 병원 소속이면 조회 가능
create policy partnerships_select_member
  on public.hospital_partnerships for select
  to authenticated
  using (
    upper_hospital_id   = public.current_hospital_id()
    or partner_hospital_id = public.current_hospital_id()
  );

-- ========== users ==========
alter table public.users enable row level security;

-- 자기 자신의 프로필은 항상 조회 가능
create policy users_select_self
  on public.users for select
  to authenticated
  using (id = auth.uid());

-- 같은 병원 동료 조회 가능 (대시보드용)
create policy users_select_same_hospital
  on public.users for select
  to authenticated
  using (hospital_id = public.current_hospital_id());

create policy users_update_self
  on public.users for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ========== transfer_requests ==========
alter table public.transfer_requests enable row level security;

-- 요청자 병원 OR 후보로 지정된 협력병원만 열람 가능
create policy transfer_requests_select_participants
  on public.transfer_requests for select
  to authenticated
  using (
    requester_hospital_id = public.current_hospital_id()
    or exists (
      select 1 from public.transfer_candidates c
       where c.request_id          = transfer_requests.id
         and c.partner_hospital_id = public.current_hospital_id()
    )
  );

-- requester만 INSERT 가능 (본인 병원 ID + 본인 user_id로)
create policy transfer_requests_insert_requester
  on public.transfer_requests for insert
  to authenticated
  with check (
    public.current_app_role() = 'requester'
    and requester_hospital_id = public.current_hospital_id()
    and requester_user_id     = auth.uid()
  );

-- 요청자 병원 또는 수용 처리를 하는 협력병원만 UPDATE 가능
-- (실제 상태 전환 로직은 RPC 함수에서 추가 검증)
create policy transfer_requests_update_participants
  on public.transfer_requests for update
  to authenticated
  using (
    requester_hospital_id = public.current_hospital_id()
    or exists (
      select 1 from public.transfer_candidates c
       where c.request_id          = transfer_requests.id
         and c.partner_hospital_id = public.current_hospital_id()
    )
  );

-- ========== transfer_candidates ==========
alter table public.transfer_candidates enable row level security;

-- 요청자 병원 또는 해당 후보 병원만 조회
create policy transfer_candidates_select_participants
  on public.transfer_candidates for select
  to authenticated
  using (
    partner_hospital_id = public.current_hospital_id()
    or exists (
      select 1 from public.transfer_requests r
       where r.id = transfer_candidates.request_id
         and r.requester_hospital_id = public.current_hospital_id()
    )
  );

-- 요청 생성 시 서버가 candidates를 채우므로 requester 역할만 INSERT
create policy transfer_candidates_insert_requester
  on public.transfer_candidates for insert
  to authenticated
  with check (
    public.current_app_role() = 'requester'
    and exists (
      select 1 from public.transfer_requests r
       where r.id = request_id
         and r.requester_hospital_id = public.current_hospital_id()
    )
  );

-- 해당 후보 병원의 acceptor만 자기 행 UPDATE 가능
create policy transfer_candidates_update_self
  on public.transfer_candidates for update
  to authenticated
  using (
    partner_hospital_id = public.current_hospital_id()
    and public.current_app_role() = 'acceptor'
  )
  with check (partner_hospital_id = public.current_hospital_id());

-- ========== notifications ==========
alter table public.notifications enable row level security;

create policy notifications_select_own
  on public.notifications for select
  to authenticated
  using (user_id = auth.uid());

create policy notifications_update_own
  on public.notifications for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ========== push_subscriptions ==========
alter table public.push_subscriptions enable row level security;

create policy push_subs_own_all
  on public.push_subscriptions for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
