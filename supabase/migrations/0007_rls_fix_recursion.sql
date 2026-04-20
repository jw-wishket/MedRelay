-- transfer_requests <-> transfer_candidates RLS 정책의 상호 참조로
-- "infinite recursion" 오류 발생. SECURITY DEFINER 헬퍼로 서브쿼리 우회.

create or replace function public.is_candidate_for_request(
  p_request_id  uuid,
  p_hospital_id uuid
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
      from public.transfer_candidates
     where request_id          = p_request_id
       and partner_hospital_id = p_hospital_id
  )
$$;

create or replace function public.is_requester_of_request(
  p_request_id  uuid,
  p_hospital_id uuid
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
      from public.transfer_requests
     where id                    = p_request_id
       and requester_hospital_id = p_hospital_id
  )
$$;

grant execute on function public.is_candidate_for_request(uuid, uuid)  to authenticated;
grant execute on function public.is_requester_of_request(uuid, uuid)   to authenticated;

-- transfer_requests
drop policy if exists transfer_requests_select_participants on public.transfer_requests;
create policy transfer_requests_select_participants
  on public.transfer_requests for select
  to authenticated
  using (
    requester_hospital_id = public.current_hospital_id()
    or public.is_candidate_for_request(id, public.current_hospital_id())
  );

drop policy if exists transfer_requests_update_participants on public.transfer_requests;
create policy transfer_requests_update_participants
  on public.transfer_requests for update
  to authenticated
  using (
    requester_hospital_id = public.current_hospital_id()
    or public.is_candidate_for_request(id, public.current_hospital_id())
  );

-- transfer_candidates
drop policy if exists transfer_candidates_select_participants on public.transfer_candidates;
create policy transfer_candidates_select_participants
  on public.transfer_candidates for select
  to authenticated
  using (
    partner_hospital_id = public.current_hospital_id()
    or public.is_requester_of_request(request_id, public.current_hospital_id())
  );

drop policy if exists transfer_candidates_insert_requester on public.transfer_candidates;
create policy transfer_candidates_insert_requester
  on public.transfer_candidates for insert
  to authenticated
  with check (
    public.current_app_role() = 'requester'
    and public.is_requester_of_request(request_id, public.current_hospital_id())
  );
