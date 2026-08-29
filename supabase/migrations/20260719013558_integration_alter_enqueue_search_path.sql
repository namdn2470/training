
-- BE-1.7 Turn B4b — Hotfix: enqueue_integration_event search_path includes extensions
-- Migration: be-1.7_hotfix_enqueue_search_path
-- Purpose: Extend search_path to include extensions schema so pgcrypto digest() resolves inside enqueue_integration_event.
-- Scope: integration, notification
-- Risk: LOW
-- Backward compatible: YES
-- Data migration: NO
-- Requires downtime: NO
-- Author: BE-1.7
-- Related stage: BE-1.7
-- Verification: SELECT proconfig FROM pg_proc WHERE proname='enqueue_integration_event';
-- Rollback strategy: Forward-fix only per BE-0.4 governance.

ALTER FUNCTION public.enqueue_integration_event(text,integer,text,uuid,uuid,uuid,uuid,jsonb,jsonb,uuid,uuid,text,public.integration_event_priority,integer,uuid) SET search_path = public, extensions;