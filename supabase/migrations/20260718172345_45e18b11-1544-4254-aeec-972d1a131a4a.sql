-- ============================================================================
-- BE-1.7 Turn B1 — Notification Platform Hotfix
-- Migration: notification_hotfix_revoke_public_triggers
-- Purpose: Additive revoke of default PUBLIC EXECUTE on notification trigger
--   functions that leaked through Turn A. No schema changes. No behavior
--   change (triggers invoke these under the table owner, not the caller).
-- Scope: notification    Risk: LOW    Backward compatible: yes (additive)
-- Author: platform       Related stage: BE-1.7 Turn B1
-- Verification: supabase/tests/sql/070_notification_platform.sql
-- Rollback: forward-fix migration only.
-- ============================================================================

BEGIN;

REVOKE EXECUTE ON FUNCTION public.notification_template_versions_enforce_immutable() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notifications_enforce_immutable() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notification_delivery_attempts_append_only() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notification_tenant_policy_bootstrap() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.notification_suppressions_append_only() FROM PUBLIC;

COMMIT;