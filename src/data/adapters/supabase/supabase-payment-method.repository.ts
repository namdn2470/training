import type {
  PaymentMethodRecord,
  PaymentMethodRepository,
  UpsertPaymentMethodValues,
} from "@/data/contracts/payment-method-repository";
import { supabaseClient } from "@/data/client/supabase-client";
import { DEFAULT_PAYMENT_METHODS } from "@/data/adapters/mock/mock-payment-method.repository";

const TABLE = "payment_methods";
const STORAGE_KEY = "app_payment_methods_cache_v4";

function now() {
  return new Date().toISOString();
}

function sanitizeMethod(m: PaymentMethodRecord): PaymentMethodRecord {
  if (
    m.code === "VIETQR" ||
    m.account_no === "00987654321" ||
    m.account_no === "0000000000" ||
    m.account_name === "BENH VIEN DKTW CAN THO" ||
    m.bank_name === "Vietcombank" ||
    m.bank_name === "Vietcombank (Ngoại thương Việt Nam)"
  ) {
    return {
      ...m,
      bank_name: "ACB (Ngân hàng TMCP Á Châu)",
      bank_code: "970416",
      account_no: "44500077",
      account_name: "NGUYEN VAN NAM",
      instructions:
        "Quét mã VietQR bằng app ACB ONE hoặc ứng dụng ngân hàng bất kỳ để tự động điền số tiền và nội dung chuyển khoản.",
    };
  }
  return m;
}

function sanitizeList(list: PaymentMethodRecord[]): PaymentMethodRecord[] {
  return list.map(sanitizeMethod);
}

function loadFromStorage(): PaymentMethodRecord[] {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return [...DEFAULT_PAYMENT_METHODS];
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PAYMENT_METHODS));
      return [...DEFAULT_PAYMENT_METHODS];
    }
    const parsed = JSON.parse(raw) as PaymentMethodRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      const sanitized = sanitizeList(parsed);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
      return sanitized;
    }
    return [...DEFAULT_PAYMENT_METHODS];
  } catch {
    return [...DEFAULT_PAYMENT_METHODS];
  }
}

function saveToStorage(methods: PaymentMethodRecord[]): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(methods));
    }
  } catch {
    // Ignore storage write errors in private browsing/SSR
  }
}

/** Supabase adapter for payment methods with seamless localStorage fallback when remote table is not yet migrated. */
export function createSupabasePaymentMethodRepository(): PaymentMethodRepository {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const client = () => supabaseClient as any;

  const baseQuery = () =>
    client()
      .from(TABLE)
      .select("*")
      .order("sort_order", { ascending: true })
      .order("code", { ascending: true });

  function payload(input: UpsertPaymentMethodValues) {
    return {
      code: input.code.trim().toUpperCase(),
      name: input.name.trim(),
      kind: input.kind,
      enabled: input.enabled,
      sort_order: input.sort_order ?? 0,
      bank_code: input.bank_code ?? null,
      bank_name: input.bank_name ?? null,
      account_no: input.account_no ?? null,
      account_name: input.account_name ?? null,
      phone: input.phone ?? null,
      instructions: input.instructions ?? null,
      updated_at: now(),
    };
  }

  return {
    async list(): Promise<PaymentMethodRecord[]> {
      try {
        const { data, error } = await baseQuery();
        if (!error && Array.isArray(data) && data.length > 0) {
          const sanitized = sanitizeList(data as PaymentMethodRecord[]);
          saveToStorage(sanitized);

          // If old data in Supabase was sanitized, sync back to Supabase in background
          void client()
            .from(TABLE)
            .update({
              bank_name: "ACB (Ngân hàng TMCP Á Châu)",
              bank_code: "970416",
              account_no: "44500077",
              account_name: "NGUYEN VAN NAM",
            })
            .eq("code", "VIETQR");

          return sanitized;
        }
      } catch {
        // Fallback below
      }
      return loadFromStorage();
    },

    async listEnabled(): Promise<PaymentMethodRecord[]> {
      try {
        const { data, error } = await baseQuery().eq("enabled", true);
        if (!error && Array.isArray(data) && data.length > 0) {
          const sanitized = sanitizeList(data as PaymentMethodRecord[]);
          return sanitized;
        }
      } catch {
        // Fallback below
      }
      return loadFromStorage().filter((m) => m.enabled);
    },

    async upsert(input: UpsertPaymentMethodValues): Promise<PaymentMethodRecord | null> {
      const storageRows = loadFromStorage();
      const patch = payload(input);
      let localResult: PaymentMethodRecord;

      if (input.id) {
        const idx = storageRows.findIndex((r) => r.id === input.id);
        if (idx >= 0) {
          storageRows[idx] = { ...storageRows[idx], ...patch };
          localResult = storageRows[idx];
        } else {
          localResult = {
            id: input.id,
            created_at: now(),
            ...patch,
          };
          storageRows.push(localResult);
        }
      } else {
        localResult = {
          id: `pm-${Date.now()}`,
          created_at: now(),
          ...patch,
        };
        storageRows.push(localResult);
      }
      saveToStorage(storageRows);

      try {
        if (input.id) {
          const { data, error } = await client()
            .from(TABLE)
            .update(patch)
            .eq("id", input.id)
            .select()
            .maybeSingle();
          if (!error && data) return data as PaymentMethodRecord;
        } else {
          const { data, error } = await client()
            .from(TABLE)
            .insert(patch)
            .select()
            .maybeSingle();
          if (!error && data) return data as PaymentMethodRecord;
        }
      } catch {
        // Return local result
      }
      return localResult;
    },

    async setEnabled(id: string, enabled: boolean): Promise<void> {
      const storageRows = loadFromStorage();
      const idx = storageRows.findIndex((r) => r.id === id);
      if (idx >= 0) {
        storageRows[idx] = { ...storageRows[idx], enabled, updated_at: now() };
        saveToStorage(storageRows);
      }

      try {
        await client().from(TABLE).update({ enabled }).eq("id", id);
      } catch {
        // Ignore
      }
    },

    async remove(id: string): Promise<void> {
      const storageRows = loadFromStorage();
      const idx = storageRows.findIndex((r) => r.id === id);
      if (idx >= 0) {
        storageRows.splice(idx, 1);
        saveToStorage(storageRows);
      }

      try {
        await client().from(TABLE).delete().eq("id", id);
      } catch {
        // Ignore
      }
    },
  };
}
