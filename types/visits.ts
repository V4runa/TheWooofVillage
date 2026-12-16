export type VisitStatus = "new" | "confirmed" | "completed" | "cancelled";

export type VisitDogRef = {
  name: string;
  slug: string | null;
  status: string;
} | null;

export type VisitRequest = {
  id: string;
  created_at: string;
  updated_at: string;
  dog_id: string | null;
  dog_name: string;
  buyer_name: string;
  buyer_phone: string | null;
  buyer_email: string | null;
  note: string | null;
  requested_at: string;
  confirmed_at: string | null;
  status: VisitStatus;
  dogs?: VisitDogRef;
};
