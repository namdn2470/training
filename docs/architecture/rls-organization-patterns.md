# RLS Patterns for Organization-Scoped Tables

Every table introduced from BE-1.2 onward that stores tenant-scoped data must follow the patterns below. They compose with the BE-1.1 helpers and let RLS reason about tenant / facility / department scope without hand-rolled joins in every policy.

## Table shape

```sql
CREATE TABLE public.<name> (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  facility_id uuid,     -- optional depending on scope
  department_id uuid,   -- optional depending on scope
  -- ... domain columns ...
  CONSTRAINT <name>_tenant_fk FOREIGN KEY (tenant_id) REFERENCES public.tenants(id) ON DELETE RESTRICT,
  CONSTRAINT <name>_facility_fk FOREIGN KEY (tenant_id, facility_id)
    REFERENCES public.facilities (tenant_id, id) ON DELETE RESTRICT,
  CONSTRAINT <name>_department_fk FOREIGN KEY (tenant_id, facility_id, department_id)
    REFERENCES public.departments (tenant_id, facility_id, id) ON DELETE RESTRICT
);
```

Composite FKs are non-negotiable — a plain `facility_id` FK lets a bad write reference a facility in a different tenant. Do not add a "helper" trigger to compensate; enforce with the FK.

## Canonical policies

### Tenant-scoped read

```sql
CREATE POLICY <name>_select_tenant ON public.<name>
  FOR SELECT TO authenticated
  USING (public.has_tenant_membership(tenant_id));
```

### Facility-scoped read (narrower)

```sql
CREATE POLICY <name>_select_facility ON public.<name>
  FOR SELECT TO authenticated
  USING (public.has_facility_membership(facility_id));
```

### Writer of own record

```sql
CREATE POLICY <name>_insert_own ON public.<name>
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_tenant_membership(tenant_id)
    AND created_by = auth.uid()
  );
```

## Rules the SQL lint enforces

- No `USING (true)`, no `WITH CHECK (true)`.
- No `GRANT ALL` to `anon` or `authenticated`.
- Every `SECURITY DEFINER` function sets `search_path`.
- No hard-coded cloud URLs or service-role keys.

## Grants block

Every table ships this grants block in the same migration:

```sql
GRANT SELECT ON public.<name> TO authenticated;
GRANT ALL    ON public.<name> TO service_role;
-- No GRANT to anon unless a policy explicitly allows anon reads (rare).
```

`ENABLE ROW LEVEL SECURITY` **and** `FORCE ROW LEVEL SECURITY` immediately after grants — force protects against a table owner performing an unpoliced read.
