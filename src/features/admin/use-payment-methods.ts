import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getRepositories } from "@/data/repository-provider";
import type {
  PaymentMethodRecord,
  UpsertPaymentMethodValues,
  PaymentMethodKind,
} from "@/data/contracts/payment-method-repository";
import { DEFAULT_PAYMENT_METHODS } from "@/data/adapters/mock/mock-payment-method.repository";

export type { PaymentMethodRecord, UpsertPaymentMethodValues, PaymentMethodKind };

export const PAYMENT_METHOD_QUERY_KEY = ["admin", "payment-methods"] as const;
export const ENABLED_PAYMENT_METHODS_QUERY_KEY = ["payment-methods", "enabled"] as const;

export function usePaymentMethods() {
  return useQuery({
    queryKey: PAYMENT_METHOD_QUERY_KEY,
    queryFn: async (): Promise<PaymentMethodRecord[]> => {
      const repo = getRepositories().paymentMethod;
      return await repo.list();
    },
    staleTime: 10_000,
  });
}

export function useEnabledPaymentMethods() {
  return useQuery({
    queryKey: ENABLED_PAYMENT_METHODS_QUERY_KEY,
    queryFn: async (): Promise<PaymentMethodRecord[]> => {
      const repo = getRepositories().paymentMethod;
      return await repo.listEnabled();
    },
    staleTime: 10_000,
  });
}

export function useTogglePaymentMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, enabled, name }: { id: string; enabled: boolean; name?: string }) => {
      const repo = getRepositories().paymentMethod;
      await repo.setEnabled(id, enabled);
      return { id, enabled, name };
    },
    onSuccess: ({ enabled, name }) => {
      void queryClient.invalidateQueries({ queryKey: PAYMENT_METHOD_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ENABLED_PAYMENT_METHODS_QUERY_KEY });
      toast.success(
        enabled
          ? `Đã bật phương thức thanh toán ${name ? `"${name}"` : ""}`
          : `Đã tắt phương thức thanh toán ${name ? `"${name}"` : ""}`,
      );
    },
    onError: (err) => {
      toast.error(`Không thể cập nhật trạng thái: ${err instanceof Error ? err.message : String(err)}`);
    },
  });
}

export function useUpsertPaymentMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpsertPaymentMethodValues) => {
      const repo = getRepositories().paymentMethod;
      return await repo.upsert(input);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: PAYMENT_METHOD_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ENABLED_PAYMENT_METHODS_QUERY_KEY });
      toast.success(`Đã lưu cấu hình phương thức "${saved?.name ?? "thành công"}"`);
    },
    onError: (err) => {
      toast.error(`Lỗi khi lưu cấu hình: ${err instanceof Error ? err.message : String(err)}`);
    },
  });
}

export function useDeletePaymentMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const repo = getRepositories().paymentMethod;
      await repo.remove(id);
      return { id, name };
    },
    onSuccess: ({ name }) => {
      void queryClient.invalidateQueries({ queryKey: PAYMENT_METHOD_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ENABLED_PAYMENT_METHODS_QUERY_KEY });
      toast.success(`Đã xóa phương thức "${name}"`);
    },
    onError: (err) => {
      toast.error(`Không thể xóa: ${err instanceof Error ? err.message : String(err)}`);
    },
  });
}

export function useRestoreDefaultPaymentMethods() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const repo = getRepositories().paymentMethod;
      // Upsert all default payment methods
      for (const item of DEFAULT_PAYMENT_METHODS) {
        await repo.upsert({
          code: item.code,
          name: item.name,
          kind: item.kind,
          enabled: item.enabled,
          sort_order: item.sort_order,
          bank_code: item.bank_code,
          bank_name: item.bank_name,
          account_no: item.account_no,
          account_name: item.account_name,
          phone: item.phone,
          instructions: item.instructions,
        });
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: PAYMENT_METHOD_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ENABLED_PAYMENT_METHODS_QUERY_KEY });
      toast.success("Đã khôi phục các phương thức thanh toán mẫu chuẩn");
    },
    onError: (err) => {
      toast.error(`Không thể khôi phục: ${err instanceof Error ? err.message : String(err)}`);
    },
  });
}
