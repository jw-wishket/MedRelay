-- 병원 + 파트너십 기본 테이블
-- Phase 0 MVP: 멀티테넌시의 기준이 되는 hospitals 테이블과 상급↔협력 연결 테이블

create extension if not exists "pgcrypto";

create type hospital_type as enum ('upper', 'partner');
create type partnership_status as enum ('active', 'inactive');

create table public.hospitals (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  type            hospital_type not null,
  address         text,
  phone           text,
  region          text,
  total_beds      integer,
  available_beds  integer,
  beds_updated_at timestamptz,
  created_at      timestamptz not null default now()
);

comment on column public.hospitals.region is '후보 매칭을 위한 지역 태그 (예: "서울", "경기남부")';
comment on column public.hospitals.available_beds is '협력병원에서 수동 업데이트하는 가용 병상';

create table public.hospital_partnerships (
  upper_hospital_id   uuid not null references public.hospitals(id) on delete cascade,
  partner_hospital_id uuid not null references public.hospitals(id) on delete cascade,
  status              partnership_status not null default 'active',
  created_at          timestamptz not null default now(),
  primary key (upper_hospital_id, partner_hospital_id),
  check (upper_hospital_id <> partner_hospital_id)
);

create index hospital_partnerships_partner_idx
  on public.hospital_partnerships (partner_hospital_id);
