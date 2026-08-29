/**
 * Single browser Supabase client boundary. Re-exports the generated client so
 * that adapter code depends on `src/data/client/*` rather than the integration
 * folder directly. Never exposes a service-role client to the browser bundle.
 */
export { supabase as supabaseClient } from "@/integrations/supabase/client";
