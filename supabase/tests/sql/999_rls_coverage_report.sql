-- RLS regression coverage report.
-- Prints, as a plain result set, every policy exercised by the suites in
-- supabase/tests/sql/*.sql alongside the expected row-count outcome for
-- anon vs authenticated callers. Purely descriptive — no assertions — so
-- it always runs last and produces a stable table in CI logs.

\echo
\echo ============================================================
\echo  RLS regression coverage report
\echo  Legend: rows = SELECT count expected;  0/write = write blocked
\echo ============================================================

WITH coverage(suite, table_name, policy, cmd, anon_expected, authed_expected) AS (
  VALUES
  -- 080_rls_regression_roles_docs_referrals.sql — structural + zero-row invariants
  ('080-structural', 'role_grant_rules',      'role_grant_rules_select_permissioned', 'SELECT', '0 rows (no grants)',    '0 rows without identity.role.*'),
  ('080-structural', 'documents',             'documents_read',                       'SELECT', '0 rows (no grants)',    '0 rows without documents.read/share'),
  ('080-structural', 'document_shares',       'document_shares_read',                 'SELECT', '0 rows (no grants)',    '0 rows without can_view_document'),
  ('080-structural', 'referral_plans',        'referral_plans_read',                  'SELECT', '0 rows (no grants)',    '0 rows without referral.plan.read'),
  ('080-structural', 'referral_units',        'referral_units_read',                  'SELECT', '0 rows (no grants)',    '0 rows without referral.unit.read'),
  ('080-structural', 'referral_activities',   'referral_activities_read',             'SELECT', '0 rows (no grants)',    '0 rows without referral.activity.read'),

  -- 090_rls_behavior_docs_referrals.sql — Alice (TENANT_ADMIN) / Bob (no role)
  ('090-behavior',   'documents',             'documents_insert',                     'INSERT', 'rejected (no grants)',  'Alice: 1 row  |  Bob: rejected'),
  ('090-behavior',   'documents',             'documents_update',                     'UPDATE', 'rejected (no grants)',  'Alice: 1 row  |  Bob: 0 rows'),
  ('090-behavior',   'documents',             'documents_delete',                     'DELETE', 'rejected (no grants)',  'Alice: 1 row  |  Bob: 0 rows'),
  ('090-behavior',   'referral_units',        'referral_units_insert',                'INSERT', 'rejected (no grants)',  'Alice: 1 row  |  Bob: rejected'),
  ('090-behavior',   'referral_plans',        'referral_plans_insert',                'INSERT', 'rejected (no grants)',  'Alice: 1 row  |  Bob: rejected'),
  ('090-behavior',   'referral_plans',        'referral_plans_update',                'UPDATE', 'rejected (no grants)',  'Alice: 1 row  |  Bob: 0 rows'),
  ('090-behavior',   'referral_activities',   'referral_activities_insert',           'INSERT', 'rejected (no grants)',  'Alice: 1 row  |  Bob: rejected'),
  ('090-behavior',   'referral_activities',   'referral_activities_delete',           'DELETE', 'rejected (no grants)',  'Alice: 1 row  |  Bob: 0 rows'),
  ('090-behavior',   'documents',             'documents_insert (WITH CHECK)',        'INSERT', 'rejected',              'Alice cross-tenant: rejected'),
  ('090-behavior',   'referral_plans',        'referral_plans_insert (WITH CHECK)',   'INSERT', 'rejected',              'Alice cross-tenant: rejected'),
  ('090-behavior',   'referral_units',        'referral_units_insert (WITH CHECK)',   'INSERT', 'rejected',              'Alice cross-tenant: rejected'),

  -- 100_rls_behavior_documents_storage.sql — documents bucket
  ('100-storage',    'storage.objects',       'documents_bucket_read',                'SELECT', '0 rows (not in TO anon)', 'Alice: 2 rows  |  Bob: 1 (shared)  |  Carol: 0'),
  ('100-storage',    'storage.objects',       'documents_bucket_insert',              'INSERT', 'rejected',              'Alice: 1 row  |  Bob/Carol: rejected'),
  ('100-storage',    'storage.objects',       'documents_bucket_update',              'UPDATE', 'rejected',              'Alice: 1 row  |  Bob/Carol: 0 rows'),
  ('100-storage',    'storage.objects',       'documents_bucket_delete',              'DELETE', 'rejected',              'Alice: 1 row  |  Bob/Carol: 0 rows'),
  ('100-storage',    'storage.objects',       'documents_bucket_insert (cross-tenant)','INSERT','rejected',              'Alice cross-tenant: rejected')
)
SELECT
  suite,
  table_name,
  policy,
  cmd,
  anon_expected     AS "anon caller",
  authed_expected   AS "authenticated caller"
FROM coverage
ORDER BY suite, table_name, cmd, policy;

\echo
\echo Total policies exercised:
SELECT count(*) AS policies_covered FROM (
  VALUES
    ('role_grant_rules_select_permissioned'),('documents_read'),('document_shares_read'),
    ('referral_plans_read'),('referral_units_read'),('referral_activities_read'),
    ('documents_insert'),('documents_update'),('documents_delete'),
    ('referral_units_insert'),('referral_plans_insert'),('referral_plans_update'),
    ('referral_activities_insert'),('referral_activities_delete'),
    ('documents_bucket_read'),('documents_bucket_insert'),
    ('documents_bucket_update'),('documents_bucket_delete')
) AS p(name);
\echo ============================================================
