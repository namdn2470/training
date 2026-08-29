-- Production bootstrap — minimum system data. No demo content, no default credentials.

BEGIN;

-- BE-0.4 has no production bootstrap content. BE-1.1 introduces tenants/facilities/departments.
SELECT 1;

COMMIT;
