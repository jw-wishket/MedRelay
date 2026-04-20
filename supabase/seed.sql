-- MedRelay Phase 0 시드: 상급 1 + 협력 5 + 테스트 계정 6명
-- 로컬 개발 전용. 프로덕션에서 실행 금지.

-- ==================== 병원 ====================
insert into public.hospitals (id, name, type, region, address, phone, total_beds, available_beds, beds_updated_at)
values
  ('11111111-1111-1111-1111-111111111111', '서울상급종합병원', 'upper',   '서울',     '서울시 종로구 1', '02-0000-0001', null, null, null),
  ('22222222-2222-2222-2222-222222222222', '강남재활요양병원', 'partner', '서울',     '서울시 강남구 1', '02-0000-0002', 120,  14,   now()),
  ('33333333-3333-3333-3333-333333333333', '은평협력병원',     'partner', '서울',     '서울시 은평구 1', '02-0000-0003', 80,   5,    now()),
  ('44444444-4444-4444-4444-444444444444', '수원재활병원',     'partner', '경기남부', '수원시 영통구 1', '031-000-0004', 150, 22,   now()),
  ('55555555-5555-5555-5555-555555555555', '성남요양병원',     'partner', '경기남부', '성남시 분당구 1', '031-000-0005', 100, 0,    now()),
  ('66666666-6666-6666-6666-666666666666', '인천연계병원',     'partner', '인천',     '인천시 남동구 1', '032-000-0006', 90,  8,    now());

-- ==================== 파트너십 ====================
insert into public.hospital_partnerships (upper_hospital_id, partner_hospital_id, status)
select '11111111-1111-1111-1111-111111111111', id, 'active'
  from public.hospitals
 where type = 'partner';

-- ==================== 테스트 사용자 ====================
-- 주의: auth.users 직접 INSERT는 supabase 로컬 개발에서만 동작 (프로덕션은 Auth API 사용)
-- 비밀번호 대신 Magic Link 사용이 전제이지만, 로컬 테스트 편의를 위해 임시 비밀번호 세팅

do $$
declare
  v_upper_req_id  uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  v_partner_a_id  uuid := 'aaaaaaaa-0000-0000-0000-000000000002';
  v_partner_b_id  uuid := 'aaaaaaaa-0000-0000-0000-000000000003';
  v_partner_c_id  uuid := 'aaaaaaaa-0000-0000-0000-000000000004';
  v_partner_d_id  uuid := 'aaaaaaaa-0000-0000-0000-000000000005';
  v_partner_e_id  uuid := 'aaaaaaaa-0000-0000-0000-000000000006';
  v_encrypted_pw  text := crypt('medrelay123', gen_salt('bf'));
begin
  -- auth.users INSERT
  -- GoTrue는 varchar 컬럼이 NULL이면 Scan 실패 → 빈 문자열로 명시 필수
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token,
    email_change_token_new, email_change, email_change_token_current,
    reauthentication_token, phone_change, phone_change_token
  ) values
    ('00000000-0000-0000-0000-000000000000', v_upper_req_id, 'authenticated', 'authenticated',
     'req@upper.test', v_encrypted_pw, now(), now(), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
     '', '', '', '', '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_partner_a_id, 'authenticated', 'authenticated',
     'acc@gangnam.test', v_encrypted_pw, now(), now(), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
     '', '', '', '', '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_partner_b_id, 'authenticated', 'authenticated',
     'acc@eunpyeong.test', v_encrypted_pw, now(), now(), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
     '', '', '', '', '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_partner_c_id, 'authenticated', 'authenticated',
     'acc@suwon.test', v_encrypted_pw, now(), now(), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
     '', '', '', '', '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_partner_d_id, 'authenticated', 'authenticated',
     'acc@seongnam.test', v_encrypted_pw, now(), now(), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
     '', '', '', '', '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_partner_e_id, 'authenticated', 'authenticated',
     'acc@incheon.test', v_encrypted_pw, now(), now(), now(),
     '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb,
     '', '', '', '', '', '', '', '')
  on conflict (id) do nothing;

  -- 프로필 INSERT
  insert into public.users (id, hospital_id, role, name, email, phone) values
    (v_upper_req_id,  '11111111-1111-1111-1111-111111111111', 'requester', '김요청', 'req@upper.test',       '010-0000-0001'),
    (v_partner_a_id,  '22222222-2222-2222-2222-222222222222', 'acceptor',  '이강남', 'acc@gangnam.test',     '010-0000-0002'),
    (v_partner_b_id,  '33333333-3333-3333-3333-333333333333', 'acceptor',  '박은평', 'acc@eunpyeong.test',   '010-0000-0003'),
    (v_partner_c_id,  '44444444-4444-4444-4444-444444444444', 'acceptor',  '최수원', 'acc@suwon.test',       '010-0000-0004'),
    (v_partner_d_id,  '55555555-5555-5555-5555-555555555555', 'acceptor',  '정성남', 'acc@seongnam.test',    '010-0000-0005'),
    (v_partner_e_id,  '66666666-6666-6666-6666-666666666666', 'acceptor',  '한인천', 'acc@incheon.test',     '010-0000-0006')
  on conflict (id) do nothing;
end $$;
