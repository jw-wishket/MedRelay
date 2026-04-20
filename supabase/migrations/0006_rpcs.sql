-- 비즈니스 로직 RPC: 요청 생성 + 후보 매칭, 수용, 거절, 완료, 취소
-- 상태 전환의 원자성과 동시성 제어를 위해 모두 SECURITY DEFINER + 명시적 체크

-- 회송 요청 생성 + 후보 병원 스냅샷 자동 생성
create or replace function public.create_transfer_request(
  p_age_group         text,
  p_gender            text,
  p_primary_diagnosis text,
  p_adl_level         adl_level,
  p_oxygen_required   boolean,
  p_infection_status  text,
  p_preferred_region  text,
  p_notes             text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user       record;
  v_request_id uuid;
  v_candidates integer;
begin
  -- 요청자 검증
  select u.id, u.hospital_id, u.role, h.type
    into v_user
    from public.users u
    join public.hospitals h on h.id = u.hospital_id
   where u.id = auth.uid();

  if v_user.id is null then
    raise exception 'user profile not found';
  end if;

  if v_user.role <> 'requester' or v_user.type <> 'upper' then
    raise exception 'only upper-hospital requesters can create requests';
  end if;

  insert into public.transfer_requests (
    requester_hospital_id, requester_user_id,
    age_group, gender, primary_diagnosis,
    adl_level, oxygen_required, infection_status,
    preferred_region, notes
  ) values (
    v_user.hospital_id, v_user.id,
    p_age_group, p_gender, p_primary_diagnosis,
    p_adl_level, p_oxygen_required, p_infection_status,
    p_preferred_region, p_notes
  )
  returning id into v_request_id;

  -- 후보: active 파트너 + 지역 일치 (지역 미지정 시 전체 파트너)
  insert into public.transfer_candidates (request_id, partner_hospital_id)
  select v_request_id, h.id
    from public.hospital_partnerships p
    join public.hospitals h on h.id = p.partner_hospital_id
   where p.upper_hospital_id = v_user.hospital_id
     and p.status = 'active'
     and h.type   = 'partner'
     and (p_preferred_region = '' or h.region is null or h.region = p_preferred_region);

  get diagnostics v_candidates = row_count;

  -- 매칭되는 파트너가 없으면 요청 자체를 실패 처리
  if v_candidates = 0 then
    raise exception 'no matching partner hospitals for region %', p_preferred_region;
  end if;

  -- 각 후보 acceptor에게 알림 적재
  insert into public.notifications (user_id, type, payload)
  select u.id,
         'transfer_request.new',
         jsonb_build_object('request_id', v_request_id)
    from public.transfer_candidates c
    join public.users u on u.hospital_id = c.partner_hospital_id
   where c.request_id = v_request_id
     and u.role = 'acceptor';

  -- 감사 로그
  insert into public.audit_logs (user_id, hospital_id, action, target_type, target_id)
  values (v_user.id, v_user.hospital_id, 'request.create', 'transfer_request', v_request_id);

  return v_request_id;
end;
$$;

grant execute on function public.create_transfer_request(
  text, text, text, adl_level, boolean, text, text, text
) to authenticated;

-- 수용 처리 (선착순). 첫 번째 acceptor만 성공.
create or replace function public.accept_transfer_request(
  p_request_id uuid,
  p_note       text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user         record;
  v_locked       record;
begin
  select u.id, u.hospital_id, u.role
    into v_user
    from public.users u
   where u.id = auth.uid();

  if v_user.role <> 'acceptor' then
    raise exception 'only acceptors can accept requests';
  end if;

  -- 동시 수용 방지: 요청 행을 잠금
  select id, status
    into v_locked
    from public.transfer_requests
   where id = p_request_id
   for update;

  if v_locked.id is null then
    raise exception 'request not found';
  end if;

  if v_locked.status not in ('pending', 'viewed') then
    raise exception 'request is not acceptable (current status: %)', v_locked.status;
  end if;

  -- 본 병원이 해당 요청의 후보인지 확인
  if not exists (
    select 1 from public.transfer_candidates
     where request_id          = p_request_id
       and partner_hospital_id = v_user.hospital_id
  ) then
    raise exception 'this hospital is not a candidate for this request';
  end if;

  update public.transfer_candidates
     set response     = 'accepted',
         responded_at = now(),
         response_note = p_note
   where request_id          = p_request_id
     and partner_hospital_id = v_user.hospital_id;

  update public.transfer_requests
     set status                  = 'accepted',
         accepted_by_hospital_id = v_user.hospital_id,
         accepted_at             = now()
   where id = p_request_id;

  -- 요청자에게 수용 완료 알림
  insert into public.notifications (user_id, type, payload)
  select tr.requester_user_id,
         'transfer_request.accepted',
         jsonb_build_object(
           'request_id', p_request_id,
           'accepted_by', v_user.hospital_id
         )
    from public.transfer_requests tr
   where tr.id = p_request_id;

  insert into public.audit_logs (user_id, hospital_id, action, target_type, target_id)
  values (v_user.id, v_user.hospital_id, 'request.accept', 'transfer_request', p_request_id);
end;
$$;

grant execute on function public.accept_transfer_request(uuid, text) to authenticated;

-- 거절 처리
create or replace function public.reject_transfer_request(
  p_request_id uuid,
  p_note       text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user             record;
  v_remaining        integer;
begin
  select u.id, u.hospital_id, u.role
    into v_user
    from public.users u
   where u.id = auth.uid();

  if v_user.role <> 'acceptor' then
    raise exception 'only acceptors can reject requests';
  end if;

  update public.transfer_candidates
     set response     = 'rejected',
         responded_at = now(),
         response_note = p_note
   where request_id          = p_request_id
     and partner_hospital_id = v_user.hospital_id
     and response = 'pending';

  if not found then
    raise exception 'no pending candidate row to reject';
  end if;

  -- 모든 후보가 거절했다면 요청 상태를 rejected로 전환
  select count(*)
    into v_remaining
    from public.transfer_candidates
   where request_id = p_request_id
     and response = 'pending';

  if v_remaining = 0 then
    update public.transfer_requests
       set status = 'rejected'
     where id = p_request_id
       and status in ('pending', 'viewed');
  end if;

  insert into public.audit_logs (user_id, hospital_id, action, target_type, target_id)
  values (v_user.id, v_user.hospital_id, 'request.reject', 'transfer_request', p_request_id);
end;
$$;

grant execute on function public.reject_transfer_request(uuid, text) to authenticated;

-- 완료 처리 (요청자)
create or replace function public.complete_transfer_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user record;
begin
  select u.id, u.hospital_id, u.role
    into v_user
    from public.users u
   where u.id = auth.uid();

  if v_user.role <> 'requester' then
    raise exception 'only requesters can complete';
  end if;

  update public.transfer_requests
     set status       = 'completed',
         completed_at = now()
   where id                    = p_request_id
     and requester_hospital_id = v_user.hospital_id
     and status                = 'accepted';

  if not found then
    raise exception 'request not in accepted state or not owned by your hospital';
  end if;

  insert into public.audit_logs (user_id, hospital_id, action, target_type, target_id)
  values (v_user.id, v_user.hospital_id, 'request.complete', 'transfer_request', p_request_id);
end;
$$;

grant execute on function public.complete_transfer_request(uuid) to authenticated;

-- 취소 처리 (요청자)
create or replace function public.cancel_transfer_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user record;
begin
  select u.id, u.hospital_id, u.role
    into v_user
    from public.users u
   where u.id = auth.uid();

  update public.transfer_requests
     set status       = 'cancelled',
         cancelled_at = now()
   where id                    = p_request_id
     and requester_hospital_id = v_user.hospital_id
     and status in ('pending', 'viewed');

  if not found then
    raise exception 'request not cancellable';
  end if;

  insert into public.audit_logs (user_id, hospital_id, action, target_type, target_id)
  values (v_user.id, v_user.hospital_id, 'request.cancel', 'transfer_request', p_request_id);
end;
$$;

grant execute on function public.cancel_transfer_request(uuid) to authenticated;
