/**
 * Repository contract for tuition payment-method configuration
 * (public.payment_methods): which methods are offered to applicants and the
 * receiving account / instruction details shown at checkout.
 */

export type PaymentMethodKind = "BANK_QR" | "EWALLET" | "CASH" | "CARD";

export interface PaymentMethodRecord {
  id: string;
  code: string;
  name: string;
  kind: PaymentMethodKind;
  enabled: boolean;
  sort_order: number;
  bank_code: string | null;
  bank_name: string | null;
  account_no: string | null;
  account_name: string | null;
  phone: string | null;
  instructions: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpsertPaymentMethodValues {
  id?: string;
  code: string;
  name: string;
  kind: PaymentMethodKind;
  enabled: boolean;
  sort_order?: number;
  bank_code?: string | null;
  bank_name?: string | null;
  account_no?: string | null;
  account_name?: string | null;
  phone?: string | null;
  instructions?: string | null;
}

export interface PaymentMethodRepository {
  /** All configured methods (admin view). */
  list(): Promise<PaymentMethodRecord[]>;
  /** Only the enabled methods, ordered — used by public checkout surfaces. */
  listEnabled(): Promise<PaymentMethodRecord[]>;
  upsert(input: UpsertPaymentMethodValues): Promise<PaymentMethodRecord | null>;
  setEnabled(id: string, enabled: boolean): Promise<void>;
  remove(id: string): Promise<void>;
}
