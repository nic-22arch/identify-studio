import { apiRequest } from "./client";

export type AssessmentType = "core" | "shs";
export type PaymentStatus = "pending" | "approved" | "rejected";

export interface AssessmentPrice {
  assessment_type: AssessmentType;
  price_g: string | number;
  updated_at?: string | null;
}

export interface PaymentRecord {
  id: string;
  student_id: string;
  assessment_type: AssessmentType;
  amount_g: string | number;
  payment_method: "mtn_momo";
  payment_origin: "manual" | "mtn_api";
  currency: string;
  provider_reference?: string | null;
  external_id?: string | null;
  transaction_reference: string;
  status: PaymentStatus;
  submitted_at: string;
  reviewed_at?: string | null;
  admin_note?: string | null;
}

export function getAssessmentPrices(token: string) {
  return apiRequest<AssessmentPrice[]>("/payments/prices", { token });
}

export function getMyPayments(token: string) {
  return apiRequest<PaymentRecord[]>("/payments/mine", { token });
}

export function submitManualPayment(
  token: string,
  assessment_type: AssessmentType,
  transaction_reference: string,
) {
  return apiRequest<PaymentRecord>("/payments", {
    method: "POST",
    token,
    body: { assessment_type, transaction_reference },
  });
}

export function initiateMomoPayment(
  token: string,
  assessment_type: AssessmentType,
  payer_msisdn: string,
) {
  return apiRequest<PaymentRecord>("/payments/momo/initiate", {
    method: "POST",
    token,
    body: { assessment_type, payer_msisdn },
  });
}

export function checkMomoPaymentStatus(token: string, paymentId: string) {
  return apiRequest<PaymentRecord>(
    `/payments/momo/${encodeURIComponent(paymentId)}/status`,
    { token },
  );
}
