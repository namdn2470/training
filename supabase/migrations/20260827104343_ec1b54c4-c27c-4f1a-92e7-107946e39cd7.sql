DROP FUNCTION IF EXISTS public.training_public_open_classes();
CREATE FUNCTION public.training_public_open_classes()
 RETURNS TABLE(id uuid, code text, name text, description text, mode text, start_date date, end_date date, location text, total_hours numeric, quota integer, registered integer, tuition_fee numeric, registration_deadline date, tenant_name text, specialty_code text, min_quota integer, schedule_note text, required_documents text[], status text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT c.id, c.code, c.name, c.description, c.mode::text,
         c.start_date, c.end_date, c.location, c.total_hours,
         c.quota,
         (SELECT count(*)::int FROM public.training_enrollments e WHERE e.class_id = c.id),
         c.tuition_fee, c.registration_deadline, t.name,
         c.specialty_code, c.min_quota, c.schedule_note, c.required_documents,
         c.status::text
  FROM public.training_classes c
  JOIN public.tenants t ON t.id = c.tenant_id
  WHERE c.public_registration = true
    AND c.status::text IN ('OPEN', 'IN_PROGRESS')
    AND (c.registration_deadline IS NULL OR c.registration_deadline >= current_date)
  ORDER BY c.start_date NULLS LAST, c.name
  LIMIT 100;
$function$;