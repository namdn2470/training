CREATE TABLE public.payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'EWALLET',
  enabled boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  bank_code text,
  bank_name text,
  account_no text,
  account_name text,
  phone text,
  instructions text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.payment_methods TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_methods TO authenticated;
GRANT ALL ON public.payment_methods TO service_role;

ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

CREATE POLICY payment_methods_public_read ON public.payment_methods
  FOR SELECT TO anon USING (enabled = true);

CREATE POLICY payment_methods_auth_read ON public.payment_methods
  FOR SELECT TO authenticated USING (true);

CREATE POLICY payment_methods_insert ON public.payment_methods
  FOR INSERT TO authenticated WITH CHECK (public.has_permission('system.settings.manage'));

CREATE POLICY payment_methods_update ON public.payment_methods
  FOR UPDATE TO authenticated USING (public.has_permission('system.settings.manage'))
  WITH CHECK (public.has_permission('system.settings.manage'));

CREATE POLICY payment_methods_delete ON public.payment_methods
  FOR DELETE TO authenticated USING (public.has_permission('system.settings.manage'));

CREATE OR REPLACE FUNCTION public.payment_methods_set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER trg_payment_methods_updated_at
BEFORE UPDATE ON public.payment_methods
FOR EACH ROW EXECUTE FUNCTION public.payment_methods_set_updated_at();

INSERT INTO public.payment_methods (code, name, kind, enabled, sort_order, bank_code, bank_name, account_no, account_name, phone, instructions) VALUES
  ('VIETQR', 'Chuyển khoản ngân hàng (VietQR)', 'BANK_QR', true, 10, '970436', 'Vietcombank', '0000000000', 'BENH VIEN DKTW CAN THO', NULL, 'Quét mã VietQR bằng app ngân hàng bất kỳ, số tiền và nội dung được điền sẵn.'),
  ('MOMO', 'Ví MoMo', 'EWALLET', false, 20, NULL, NULL, NULL, 'BENH VIEN DKTW CAN THO', '0900000000', 'Mở app MoMo → Chuyển tiền tới số điện thoại, nhập đúng nội dung chuyển khoản.'),
  ('ZALOPAY', 'Ví ZaloPay', 'EWALLET', false, 30, NULL, NULL, NULL, 'BENH VIEN DKTW CAN THO', '0900000000', 'Mở app ZaloPay → Chuyển tiền tới số điện thoại, nhập đúng nội dung chuyển khoản.'),
  ('VNPAY', 'VNPay QR', 'EWALLET', false, 40, NULL, NULL, NULL, 'BENH VIEN DKTW CAN THO', '0900000000', 'Mở app ngân hàng/VNPay → quét VNPay QR hoặc chuyển tới số điện thoại nhận.'),
  ('VIETTELMONEY', 'Viettel Money', 'EWALLET', false, 50, NULL, NULL, NULL, 'BENH VIEN DKTW CAN THO', '0900000000', 'Mở app Viettel Money → Chuyển tiền tới số điện thoại nhận.'),
  ('SHOPEEPAY', 'ShopeePay', 'EWALLET', false, 60, NULL, NULL, NULL, 'BENH VIEN DKTW CAN THO', '0900000000', 'Mở app ShopeePay → Chuyển tiền tới số điện thoại nhận.'),
  ('CARD', 'Thẻ nội địa/quốc tế (cổng thanh toán)', 'CARD', false, 70, NULL, NULL, NULL, NULL, NULL, 'Thanh toán bằng thẻ qua cổng thanh toán trực tuyến.'),
  ('CASH', 'Tiền mặt tại Phòng Đào tạo', 'CASH', true, 80, NULL, NULL, NULL, NULL, NULL, 'Nộp tiền mặt tại Phòng Đào tạo trong giờ hành chính (Thứ 2 – Thứ 6).');