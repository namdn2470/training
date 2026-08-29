# Permission Scope Resolution

Every `user_role_assignments` row carries a `scope_type` that constrains which resources the permission applies to. Scopes DO NOT inherit automatically; broader scopes must be granted explicitly.

## Scope shapes

| `scope_type` | Requires                                             | Grants access to                                                                  |
| ------------ | ---------------------------------------------------- | --------------------------------------------------------------------------------- |
| `GLOBAL`     | `tenant_id`, `facility_id`, `department_id` all NULL | Any tenant, any facility, any department. Reserved for `SYSTEM_ADMIN`, `AUDITOR`. |
| `TENANT`     | `tenant_id` set; facility/department NULL            | All facilities and departments inside that tenant.                                |
| `FACILITY`   | `tenant_id` + `facility_id` set; department NULL     | That facility and all departments under it.                                       |
| `DEPARTMENT` | tenant + facility + department all set               | That department only.                                                             |

The `ura_scope_shape` check constraint rejects any row that violates these shapes.

## Resolution rules

`has_permission_in_facility(code, facility_id)` returns true when the caller has an active assignment whose scope covers the target facility. Formally:

- `GLOBAL` covers every facility.
- `TENANT` covers every facility whose `tenant_id` matches.
- `FACILITY` covers only the assigned facility.
- `DEPARTMENT` does **not** cover a facility check — the caller must ask `has_permission_in_department`.

`has_permission_in_department(code, department_id)` widens: `GLOBAL` / `TENANT` / `FACILITY` scopes that cover the department's parent all grant access; a `DEPARTMENT` scope must match exactly.

`has_permission(code)` (no scope) returns true if the caller has ANY active assignment carrying the permission — used for read-your-own-context surfaces where the caller has already narrowed the query.

## What does NOT happen

- A `DEPARTMENT` assignment never grants a facility-wide permission.
- A `FACILITY` assignment in facility A never grants access to facility B.
- A `TENANT` assignment in tenant X never grants access to tenant Y.
- The frontend-selected "current tenant" is never treated as authorization proof.
