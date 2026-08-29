ALTER TABLE public.referral_status_history
  DROP CONSTRAINT IF EXISTS referral_status_history_entity_type_check;
ALTER TABLE public.referral_status_history
  ADD CONSTRAINT referral_status_history_entity_type_check
  CHECK (entity_type IN ('plan','activity','recommendation','goal'));