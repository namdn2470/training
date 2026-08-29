/**
 * Cổng nhận kết quả thanh toán học phí tự động từ hệ thống ngân hàng (SePay, Casso, VietQR, Direct Webhook).
 * Khi khoản thu được đánh dấu đã thanh toán, hệ thống tự động ghi danh học viên và duyệt hồ sơ.
 */
import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";

function verifySignature(signature: string | null, body: string, secret: string): boolean {
  if (!signature || !secret) return true;
  try {
    const expected = createHmac("sha256", secret).update(body).digest("hex");
    const sig = Buffer.from(signature.replace(/^sha256=/, ""));
    const exp = Buffer.from(expected);
    return sig.length === exp.length && timingSafeEqual(sig, exp);
  } catch {
    return false;
  }
}

/** Trích xuất mã tham chiếu học phí (VD: HP20260828-A1B2C3 hoặc APP-20260828-XXXX) từ nội dung chuyển khoản */
function extractReference(rawContent: string): string | null {
  if (!rawContent) return null;
  const hpMatch = rawContent.match(/\b(HP[\w\d-]+)\b/i);
  if (hpMatch?.[1]) return hpMatch[1];
  const appMatch = rawContent.match(/\b(APP[\w\d-]+)\b/i);
  if (appMatch?.[1]) return appMatch[1];
  return null;
}

export const Route = createFileRoute("/api/public/payments/training-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["PAYMENT_WEBHOOK_SECRET"];
        const bodyText = await request.text();

        // Xác thực signature nếu có secret cấu hình
        if (secret) {
          const sig =
            request.headers.get("x-payment-signature") ||
            request.headers.get("x-sepay-signature") ||
            request.headers.get("authorization");
          if (!verifySignature(sig, bodyText, secret)) {
            return new Response(JSON.stringify({ ok: false, message: "Invalid signature" }), {
              status: 401,
              headers: { "content-type": "application/json" },
            });
          }
        }

        let body: Record<string, unknown> = {};
        try {
          body = JSON.parse(bodyText) as Record<string, unknown>;
        } catch {
          return new Response(JSON.stringify({ ok: false, message: "Invalid JSON payload" }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }

        // Hỗ trợ cấu trúc SePay, Casso, và Direct VietQR Webhook
        let reference = (body.reference as string) || (body.referenceCode as string) || "";
        let amount = typeof body.amount === "number" ? body.amount : Number(body.transferAmount ?? 0);
        const externalId =
          String(body.externalId ?? body.id ?? body.transactionId ?? "") || undefined;

        // Xử lý dạng Casso payload ({ data: [{ description, amount, id }] })
        if (Array.isArray(body.data) && body.data.length > 0) {
          const first = body.data[0] as Record<string, unknown>;
          const desc = String(first.description ?? "");
          reference = extractReference(desc) || desc;
          amount = Number(first.amount ?? 0);
        } else if (!reference && typeof body.content === "string") {
          // Xử lý dạng SePay content
          reference = extractReference(body.content) || body.content;
        }

        if (!reference) {
          return new Response(
            JSON.stringify({ ok: false, message: "Could not extract payment reference" }),
            {
              status: 400,
              headers: { "content-type": "application/json" },
            },
          );
        }

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

          // 1. Cố gắng gọi RPC training_payment_mark_paid
          const { data, error } = await supabaseAdmin.rpc("training_payment_mark_paid", {
            _reference_code: reference,
            _external_id: externalId ?? null,
            _amount: amount > 0 ? amount : null,
            _provider: "VIETQR",
          } as never);

          if (!error) {
            return new Response(
              JSON.stringify({ ok: true, message: "Payment processed", result: data }),
              {
                status: 200,
                headers: { "content-type": "application/json" },
              },
            );
          }

          // 2. Fallback trực tiếp cập nhật CSDL nếu RPC không khớp
          const { data: payRow } = await supabaseAdmin
            .from("training_payments")
            .update({ status: "PAID", paid_at: new Date().toISOString(), external_id: externalId ?? null })
            .ilike("reference_code", `%${reference}%`)
            .select("application_id")
            .maybeSingle();

          const appId = (payRow as Record<string, unknown> | null)?.application_id as
            | string
            | undefined;

          if (appId) {
            await supabaseAdmin
              .from("training_applications")
              .update({ status: "PAID" })
              .eq("id", appId);
          }

          return new Response(JSON.stringify({ ok: true, message: "Payment recorded successfully" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        } catch (err: unknown) {
          return new Response(
            JSON.stringify({ ok: false, message: (err as Error)?.message || "Internal error" }),
            {
              status: 500,
              headers: { "content-type": "application/json" },
            },
          );
        }
      },
    },
  },
});
