
-- BE-1.7 Turn B4b — Hotfix: notification_delivery_complete_attempt search_path
-- Migration: be-1.7_hotfix_delivery_complete_search_path
-- Purpose: Extend search_path to include extensions schema so pgcrypto digest() resolves.
-- Scope: notification
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.7
-- Related stage: BE-1.7
-- Verification: SELECT proconfig FROM pg_proc WHERE proname='notification_delivery_complete_attempt';
-- Rollback strategy: Forward-fix only per BE-0.4 governance.

-- Fix search_path for notification_delivery_complete_attempt to include extensions schema
-- (pgcrypto's digest() lives in extensions; the previous search_path=public caused
--  ERROR: function digest(text, unknown) does not exist whenever a provider_message_id was returned).
ALTER FUNCTION public.notification_delivery_complete_attempt(uuid, uuid, integer, notification_attempt_status, text, text, text, text, text, integer, notification_delivery_status, timestamp with time zone)
  SET search_path = public, extensions;