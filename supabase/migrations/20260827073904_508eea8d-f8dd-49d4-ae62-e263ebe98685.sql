-- Migration: training_harden_public_registration_functions
-- Purpose: cố định search_path cho các hàm SECURITY DEFINER của luồng đăng ký công khai
-- Scope: training_registration
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: platform-team
-- Related stage: BE-1.7
-- Verification: supabase/tests/sql/095_training_crud_flows.sql
-- Rollback strategy: forward-fix migration; see docs/migration/forward-fix-and-rollback.md

ALTER FUNCTION public.training_public_open_classes() SET search_path = public;

ALTER FUNCTION public.training_submit_application(
  uuid, text, text, text, date, text, text, text, text, text, text, text, text, jsonb
) SET search_path = public;