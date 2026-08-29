REVOKE ALL ON FUNCTION public.training_payment_auto_approve() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.training_application_auto_approve_free() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.training_auto_enroll_application(uuid, text) FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.training_payment_mark_paid(text, text, numeric, text) FROM anon, authenticated;