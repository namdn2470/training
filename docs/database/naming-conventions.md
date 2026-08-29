# Naming Conventions

## Filenames

`YYYYMMDDHHMMSS_<scope>_<action>_<subject>.sql`

- 14-digit UTC timestamp (unique across the repo).
- Lowercase snake_case.
- No spaces, no punctuation, no vague names (`fix`, `update`, `changes`, `migration1`).

### Allowed scopes

`platform`, `security`, `identity`, `tenant`, `facility`, `department`, `reference`, `training`, `attendance`, `certificate`, `referral`, `audit`, `integration`, `operations`.

### Allowed actions

`create`, `alter`, `drop`, `rename`, `backfill`, `seed`, `grant`, `revoke`, `enable`, `disable`, `repair`.

`drop`, `disable`, `repair` are always HIGH risk unless the header justifies otherwise.

## Objects

- Tables: plural snake_case (`training_classes`).
- Columns: singular snake_case (`created_at`).
- Foreign keys: `<referrer>_<referred>_fk`.
- Indexes: `<table>_<columns>_idx` (partial: `_partial_idx`).
- Policies: `<table>_<operation>_<role>_<scope>` — e.g. `training_classes_select_authenticated_tenant`.
- Functions: verb_noun, snake_case (`current_tenant_id`).

## Types

- Prefer `uuid` primary keys (`id uuid primary key default gen_random_uuid()`).
- Never use email as a primary key.
- All timestamps `timestamptz`, default `now()`.
- Use enum types only for stable lifecycles.
