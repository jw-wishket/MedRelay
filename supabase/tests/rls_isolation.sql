-- RLS 격리 테스트
-- 실행: docker exec -i supabase_db_medrelay psql -U postgres -d postgres < supabase/tests/rls_isolation.sql
-- 기대: 모든 assertion이 true로 출력되어야 함.
--
-- 시나리오:
--   * 서울상급병원 요청자(req@upper.test, id=aaaa...0001, hospital=1111...)가 만든 요청을
--     경기남부 파트너 수원재활병원 소속 사용자(acc@suwon.test, id=aaaa...0004, hospital=4444...)는
--     본인이 후보일 때만 조회 가능. 후보 아닌 인천 파트너(aaaa...0006, hospital=6666...)는 조회 불가.

\set ON_ERROR_STOP on

begin;

-- 깨끗한 상태에서 시작 (이전 테스트 잔존분 제거)
delete from public.transfer_candidates
 where request_id in (
   select id from public.transfer_requests where requester_user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
     and primary_diagnosis = '__RLS_TEST_DIAG__'
 );
delete from public.transfer_requests
 where requester_user_id = 'aaaaaaaa-0000-0000-0000-000000000001'
   and primary_diagnosis = '__RLS_TEST_DIAG__';

-- ========== Setup: 요청 1건 직접 INSERT (테스트용) ==========
insert into public.transfer_requests (
  id, requester_hospital_id, requester_user_id, status,
  age_group, gender, primary_diagnosis, adl_level, oxygen_required,
  infection_status, preferred_region
) values (
  'ccccccc1-0000-0000-0000-000000000001',
  '11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-0000-0000-0000-000000000001',
  'pending',
  '70대', '남', '__RLS_TEST_DIAG__', 'partial', false,
  'none', '경기남부'
);

-- 후보: 수원재활병원(4444)만 등록
insert into public.transfer_candidates (request_id, partner_hospital_id)
values (
  'ccccccc1-0000-0000-0000-000000000001',
  '44444444-4444-4444-4444-444444444444'
);

-- ========== Test 1: authenticated 롤로 전환, req 요청자 JWT 흉내 ==========
-- 요청자는 본인 요청 조회 가능
reset role;
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","hospital_id":"11111111-1111-1111-1111-111111111111","app_role":"requester"}';

select
  (exists (select 1 from public.transfer_requests where id = 'ccccccc1-0000-0000-0000-000000000001')) as test1_requester_sees_own_request;

-- ========== Test 2: 후보 협력병원(수원) acceptor는 조회 가능 ==========
reset role;
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"aaaaaaaa-0000-0000-0000-000000000004","hospital_id":"44444444-4444-4444-4444-444444444444","app_role":"acceptor"}';

select
  (exists (select 1 from public.transfer_requests where id = 'ccccccc1-0000-0000-0000-000000000001')) as test2_candidate_partner_sees_request;

-- ========== Test 3: 후보 아닌 인천 파트너(6666) acceptor는 조회 불가 ==========
reset role;
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"aaaaaaaa-0000-0000-0000-000000000006","hospital_id":"66666666-6666-6666-6666-666666666666","app_role":"acceptor"}';

select
  (not exists (select 1 from public.transfer_requests where id = 'ccccccc1-0000-0000-0000-000000000001')) as test3_non_candidate_partner_cannot_see_request,
  (not exists (select 1 from public.transfer_candidates where request_id = 'ccccccc1-0000-0000-0000-000000000001')) as test3b_non_candidate_cannot_see_candidates;

-- ========== Test 4: 다른 상급병원 사용자도 조회 불가 (같은 role='requester'여도 hospital 다름) ==========
reset role;
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"99999999-9999-9999-9999-999999999999","hospital_id":"99999999-9999-9999-9999-999999999999","app_role":"requester"}';

select
  (not exists (select 1 from public.transfer_requests where id = 'ccccccc1-0000-0000-0000-000000000001')) as test4_other_hospital_cannot_see;

-- ========== Test 5: 감사 로그 병원별 격리 ==========
reset role;
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","hospital_id":"11111111-1111-1111-1111-111111111111","app_role":"requester"}';

-- 서울상급 소속은 본 병원 로그 읽을 수 있고, 다른 병원 로그는 결과에 포함되면 안 됨
select
  (count(*) filter (where hospital_id <> '11111111-1111-1111-1111-111111111111') = 0) as test5_audit_logs_scoped_to_hospital
  from public.audit_logs;

-- cleanup
reset role;
rollback;
