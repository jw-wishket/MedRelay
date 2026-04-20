export type HospitalType = "upper" | "partner";

export type UserRole = "requester" | "acceptor";

export type AdlLevel = "independent" | "partial" | "total";

export type TransferStatus =
  | "pending"
  | "viewed"
  | "accepted"
  | "rejected"
  | "completed"
  | "cancelled";

export type CandidateResponse = "pending" | "accepted" | "rejected";

export type PartnershipStatus = "active" | "inactive";

export interface Hospital {
  id: string;
  name: string;
  type: HospitalType;
  address: string | null;
  phone: string | null;
  total_beds: number | null;
  available_beds: number | null;
  created_at: string;
}

export interface AppUser {
  id: string;
  hospital_id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string | null;
}

export interface TransferRequest {
  id: string;
  requester_hospital_id: string;
  requester_user_id: string;
  status: TransferStatus;
  age_group: string;
  gender: string;
  primary_diagnosis: string;
  adl_level: AdlLevel;
  oxygen_required: boolean;
  infection_status: string;
  preferred_region: string;
  notes: string | null;
  accepted_by_hospital_id: string | null;
  accepted_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface TransferCandidate {
  id: string;
  request_id: string;
  partner_hospital_id: string;
  response: CandidateResponse;
  responded_at: string | null;
  response_note: string | null;
}
