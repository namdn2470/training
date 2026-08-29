-- Test seed — minimal deterministic rows for the verification harness.

BEGIN;

-- BE-0.4 has no business tables to seed. Assertions live in supabase/tests/sql/.
SELECT 1;

COMMIT;
