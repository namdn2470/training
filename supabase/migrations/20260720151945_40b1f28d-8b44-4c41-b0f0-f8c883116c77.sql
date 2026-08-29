
create or replace function public.idp_report_by_department(p_tenant_id uuid)
returns table (
  department_id uuid,
  department_code text,
  department_name text,
  facility_id uuid,
  facility_name text,
  total_assignments bigint,
  completed bigint,
  in_progress bigint,
  pending_approval bigint,
  overdue bigint,
  cancelled_or_rejected bigint,
  avg_progress_pct numeric,
  compliance_pct numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with base as (
    select
      a.*,
      (
        select om.department_id
        from public.organization_memberships om
        where om.tenant_id = a.tenant_id
          and om.user_id = a.user_id
          and om.status = 'ACTIVE'
        order by om.is_primary desc, om.created_at asc
        limit 1
      ) as dept_id
    from public.idp_assignments a
    where a.tenant_id = p_tenant_id
      and public.has_tenant_membership(a.tenant_id)
  )
  select
    d.id,
    d.code,
    coalesce(d.name, '(Chưa phân khoa)'),
    f.id,
    f.name,
    count(*)::bigint,
    count(*) filter (where b.status = 'COMPLETED')::bigint,
    count(*) filter (where b.status = 'IN_PROGRESS')::bigint,
    count(*) filter (where b.status = 'PENDING_APPROVAL')::bigint,
    count(*) filter (where b.status = 'OVERDUE' or (b.due_date < current_date and b.status not in ('COMPLETED','CANCELLED','REJECTED')))::bigint,
    count(*) filter (where b.status in ('CANCELLED','REJECTED'))::bigint,
    round(avg(b.progress_pct)::numeric, 1),
    case
      when count(*) filter (where b.status not in ('CANCELLED','REJECTED')) = 0 then 0
      else round(
        (count(*) filter (where b.status = 'COMPLETED')::numeric * 100)
        / nullif(count(*) filter (where b.status not in ('CANCELLED','REJECTED')), 0),
        1
      )
    end
  from base b
  left join public.departments d on d.id = b.dept_id
  left join public.facilities f on f.id = d.facility_id
  group by d.id, d.code, d.name, f.id, f.name
  order by d.name nulls last;
$$;

create or replace function public.idp_report_by_specialty(p_tenant_id uuid)
returns table (
  specialty text,
  total_assignments bigint,
  completed bigint,
  in_progress bigint,
  pending_approval bigint,
  overdue bigint,
  cancelled_or_rejected bigint,
  avg_progress_pct numeric,
  compliance_pct numeric
)
language sql
stable
security definer
set search_path = public
as $$
  with base as (
    select a.status, a.due_date, a.progress_pct, t.specialty
    from public.idp_assignments a
    join public.idp_templates t on t.id = a.template_id
    where a.tenant_id = p_tenant_id
      and public.has_tenant_membership(a.tenant_id)
  )
  select
    coalesce(nullif(btrim(specialty), ''), '(Không xác định)'),
    count(*)::bigint,
    count(*) filter (where status = 'COMPLETED')::bigint,
    count(*) filter (where status = 'IN_PROGRESS')::bigint,
    count(*) filter (where status = 'PENDING_APPROVAL')::bigint,
    count(*) filter (where status = 'OVERDUE' or (due_date < current_date and status not in ('COMPLETED','CANCELLED','REJECTED')))::bigint,
    count(*) filter (where status in ('CANCELLED','REJECTED'))::bigint,
    round(avg(progress_pct)::numeric, 1),
    case
      when count(*) filter (where status not in ('CANCELLED','REJECTED')) = 0 then 0
      else round(
        (count(*) filter (where status = 'COMPLETED')::numeric * 100)
        / nullif(count(*) filter (where status not in ('CANCELLED','REJECTED')), 0),
        1
      )
    end
  from base
  group by 1
  order by 1;
$$;

revoke all on function public.idp_report_by_department(uuid) from public;
revoke all on function public.idp_report_by_specialty(uuid) from public;
grant execute on function public.idp_report_by_department(uuid) to authenticated;
grant execute on function public.idp_report_by_specialty(uuid) to authenticated;
