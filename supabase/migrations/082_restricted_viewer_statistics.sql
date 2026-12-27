-- ============================================================================
-- Migration 082: restricted viewer statistics path
-- Does not change read_only grants or existing staff roles.
-- Patient rows stay behind *.view. Statistics RPCs return aggregates only.
-- Counts below 5 are suppressed. No print/export grant is added.
-- ============================================================================

INSERT INTO public.permissions (code, module, description)
VALUES
  ('portal.restricted_viewer', 'portal', 'Restricted viewer: statistics only for patient modules; no export'),
  ('critical_values.statistics', 'critical_values', 'View aggregate critical-value statistics without patient rows'),
  ('sample_rejections.statistics', 'sample_rejections', 'View aggregate sample-rejection statistics without patient rows')
ON CONFLICT (code) DO UPDATE
SET description = EXCLUDED.description;

INSERT INTO public.roles (name, display_name_en, display_name_ar, description, is_system)
VALUES (
  'restricted_viewer',
  'Restricted Viewer',
  'مشاهد مقيد',
  'Read-only portal access plus aggregate critical-value and rejection statistics. No patient rows, print, or export.',
  TRUE
)
ON CONFLICT (name) DO UPDATE
SET display_name_en = EXCLUDED.display_name_en,
    display_name_ar = EXCLUDED.display_name_ar,
    description = EXCLUDED.description;

-- Baseline matches the live read_only grants. Do not copy onto read_only.
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT rv.id, rp.permission_id
FROM public.roles rv
JOIN public.roles ro ON ro.name = 'read_only'
JOIN public.role_permissions rp ON rp.role_id = ro.id AND rp.deleted_at IS NULL
WHERE rv.name = 'restricted_viewer'
ON CONFLICT (role_id, permission_id) DO UPDATE
SET deleted_at = NULL
WHERE public.role_permissions.deleted_at IS NOT NULL;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.code IN (
  'portal.restricted_viewer',
  'critical_values.statistics',
  'sample_rejections.statistics'
)
WHERE r.name = 'restricted_viewer'
ON CONFLICT (role_id, permission_id) DO UPDATE
SET deleted_at = NULL
WHERE public.role_permissions.deleted_at IS NOT NULL;

CREATE OR REPLACE FUNCTION public.statistics_count_cell(p_count INTEGER)
RETURNS JSONB
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_count IS NULL OR p_count < 5 THEN jsonb_build_object('suppressed', TRUE)
    ELSE jsonb_build_object('suppressed', FALSE, 'count', p_count)
  END;
$$;

-- Withhold a breakdown when omitted small groups would leave a residual of 1-4.
CREATE OR REPLACE FUNCTION public.statistics_breakdown_publishable(p_total BIGINT, p_visible_sum BIGINT)
RETURNS BOOLEAN
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_total IS NULL OR p_visible_sum IS NULL THEN FALSE
    WHEN p_total - p_visible_sum <= 0 THEN TRUE
    WHEN p_total - p_visible_sum >= 5 THEN TRUE
    ELSE FALSE
  END;
$$;

CREATE OR REPLACE FUNCTION public.critical_values_statistics(
  p_date_from DATE DEFAULT NULL,
  p_date_to DATE DEFAULT NULL,
  p_department TEXT DEFAULT NULL,
  p_review_status TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total INTEGER;
  v_result JSONB;
BEGIN
  IF NOT public.has_permission('critical_values.statistics') THEN
    RAISE EXCEPTION 'Not authorized to view critical value statistics';
  END IF;

  SELECT count(*) INTO v_total
  FROM public.critical_values cv
  WHERE cv.deleted_at IS NULL
    AND (p_date_from IS NULL OR cv.record_date >= p_date_from)
    AND (p_date_to IS NULL OR cv.record_date <= p_date_to)
    AND (p_department IS NULL OR p_department = '' OR cv.department = p_department)
    AND (p_review_status IS NULL OR p_review_status = '' OR cv.review_status = p_review_status);

  SELECT jsonb_build_object(
    'total', public.statistics_count_cell(v_total),
    'byReviewStatus', CASE
      WHEN public.statistics_breakdown_publishable(
        v_total,
        COALESCE((
          SELECT sum(s.n)
          FROM (
            SELECT count(*)::INTEGER AS n
            FROM public.critical_values cv
            WHERE cv.deleted_at IS NULL
              AND (p_date_from IS NULL OR cv.record_date >= p_date_from)
              AND (p_date_to IS NULL OR cv.record_date <= p_date_to)
              AND (p_department IS NULL OR p_department = '' OR cv.department = p_department)
              AND (p_review_status IS NULL OR p_review_status = '' OR cv.review_status = p_review_status)
            GROUP BY cv.review_status
            HAVING count(*) >= 5
          ) s
        ), 0)
      ) THEN COALESCE((
        SELECT jsonb_agg(jsonb_build_object('key', s.review_status, 'value', public.statistics_count_cell(s.n)) ORDER BY s.review_status)
        FROM (
          SELECT cv.review_status, count(*)::INTEGER AS n
          FROM public.critical_values cv
          WHERE cv.deleted_at IS NULL
            AND (p_date_from IS NULL OR cv.record_date >= p_date_from)
            AND (p_date_to IS NULL OR cv.record_date <= p_date_to)
            AND (p_department IS NULL OR p_department = '' OR cv.department = p_department)
            AND (p_review_status IS NULL OR p_review_status = '' OR cv.review_status = p_review_status)
          GROUP BY cv.review_status
          HAVING count(*) >= 5
        ) s
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END,
    'byDepartment', CASE
      WHEN public.statistics_breakdown_publishable(
        v_total,
        COALESCE((
          SELECT sum(s.n)
          FROM (
            SELECT count(*)::INTEGER AS n
            FROM public.critical_values cv
            WHERE cv.deleted_at IS NULL
              AND (p_date_from IS NULL OR cv.record_date >= p_date_from)
              AND (p_date_to IS NULL OR cv.record_date <= p_date_to)
              AND (p_department IS NULL OR p_department = '' OR cv.department = p_department)
              AND (p_review_status IS NULL OR p_review_status = '' OR cv.review_status = p_review_status)
            GROUP BY cv.department
            HAVING count(*) >= 5
          ) s
        ), 0)
      ) THEN COALESCE((
        SELECT jsonb_agg(jsonb_build_object('key', s.department, 'value', public.statistics_count_cell(s.n)) ORDER BY s.department)
        FROM (
          SELECT cv.department, count(*)::INTEGER AS n
          FROM public.critical_values cv
          WHERE cv.deleted_at IS NULL
            AND (p_date_from IS NULL OR cv.record_date >= p_date_from)
            AND (p_date_to IS NULL OR cv.record_date <= p_date_to)
            AND (p_department IS NULL OR p_department = '' OR cv.department = p_department)
            AND (p_review_status IS NULL OR p_review_status = '' OR cv.review_status = p_review_status)
          GROUP BY cv.department
          HAVING count(*) >= 5
        ) s
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END,
    'byMonth', CASE
      WHEN public.statistics_breakdown_publishable(
        v_total,
        COALESCE((
          SELECT sum(s.n)
          FROM (
            SELECT count(*)::INTEGER AS n
            FROM public.critical_values cv
            WHERE cv.deleted_at IS NULL
              AND (p_date_from IS NULL OR cv.record_date >= p_date_from)
              AND (p_date_to IS NULL OR cv.record_date <= p_date_to)
              AND (p_department IS NULL OR p_department = '' OR cv.department = p_department)
              AND (p_review_status IS NULL OR p_review_status = '' OR cv.review_status = p_review_status)
            GROUP BY to_char(cv.record_date, 'YYYY-MM')
            HAVING count(*) >= 5
          ) s
        ), 0)
      ) THEN COALESCE((
        SELECT jsonb_agg(jsonb_build_object('key', s.month_key, 'value', public.statistics_count_cell(s.n)) ORDER BY s.month_key)
        FROM (
          SELECT to_char(cv.record_date, 'YYYY-MM') AS month_key, count(*)::INTEGER AS n
          FROM public.critical_values cv
          WHERE cv.deleted_at IS NULL
            AND (p_date_from IS NULL OR cv.record_date >= p_date_from)
            AND (p_date_to IS NULL OR cv.record_date <= p_date_to)
            AND (p_department IS NULL OR p_department = '' OR cv.department = p_department)
            AND (p_review_status IS NULL OR p_review_status = '' OR cv.review_status = p_review_status)
          GROUP BY to_char(cv.record_date, 'YYYY-MM')
          HAVING count(*) >= 5
        ) s
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END,
    'filters', jsonb_build_object(
      'departments', COALESCE((
        SELECT jsonb_agg(d.department ORDER BY d.department)
        FROM (
          SELECT cv.department
          FROM public.critical_values cv
          WHERE cv.deleted_at IS NULL
          GROUP BY cv.department
          HAVING count(*) >= 5
        ) d
      ), '[]'::jsonb),
      'reviewStatuses', COALESCE((
        SELECT jsonb_agg(d.review_status ORDER BY d.review_status)
        FROM (
          SELECT cv.review_status
          FROM public.critical_values cv
          WHERE cv.deleted_at IS NULL
          GROUP BY cv.review_status
          HAVING count(*) >= 5
        ) d
      ), '[]'::jsonb)
    ),
    'safeguards', jsonb_build_object(
      'minimumCellSize', 5,
      'patientRowsReturned', FALSE,
      'drillDown', FALSE
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.sample_rejections_statistics(
  p_date_from DATE DEFAULT NULL,
  p_date_to DATE DEFAULT NULL,
  p_department TEXT DEFAULT NULL,
  p_reason TEXT DEFAULT NULL,
  p_test TEXT DEFAULT NULL,
  p_tube TEXT DEFAULT NULL,
  p_replacement_status TEXT DEFAULT NULL,
  p_review_status TEXT DEFAULT NULL,
  p_discard_status TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_total INTEGER;
  v_result JSONB;
BEGIN
  IF NOT public.has_permission('sample_rejections.statistics') THEN
    RAISE EXCEPTION 'Not authorized to view sample rejection statistics';
  END IF;

  SELECT count(*) INTO v_total
  FROM public.sample_rejections sr
  WHERE sr.deleted_at IS NULL
    AND (p_date_from IS NULL OR sr.rejection_date >= p_date_from)
    AND (p_date_to IS NULL OR sr.rejection_date <= p_date_to)
    AND (p_department IS NULL OR p_department = '' OR sr.department_name = p_department)
    AND (p_reason IS NULL OR p_reason = '' OR sr.rejection_reasons ? p_reason)
    AND (p_test IS NULL OR p_test = '' OR sr.rejected_tests ? p_test)
    AND (p_tube IS NULL OR p_tube = '' OR sr.rejected_tube = p_tube)
    AND (p_replacement_status IS NULL OR p_replacement_status = '' OR sr.replacement_sample_status::TEXT = p_replacement_status)
    AND (p_review_status IS NULL OR p_review_status = '' OR sr.supervisor_review_status::TEXT = p_review_status)
    AND (p_discard_status IS NULL OR p_discard_status = '' OR sr.discard_status::TEXT = p_discard_status);

  SELECT jsonb_build_object(
    'total', public.statistics_count_cell(v_total),
    'byReason', CASE
      WHEN public.statistics_breakdown_publishable(
        v_total,
        COALESCE((
          SELECT sum(s.n)
          FROM (
            SELECT count(*)::INTEGER AS n
            FROM public.sample_rejections sr
            CROSS JOIN LATERAL jsonb_array_elements_text(sr.rejection_reasons) AS reason
            WHERE sr.deleted_at IS NULL
              AND (p_date_from IS NULL OR sr.rejection_date >= p_date_from)
              AND (p_date_to IS NULL OR sr.rejection_date <= p_date_to)
              AND (p_department IS NULL OR p_department = '' OR sr.department_name = p_department)
              AND (p_reason IS NULL OR p_reason = '' OR sr.rejection_reasons ? p_reason)
              AND (p_test IS NULL OR p_test = '' OR sr.rejected_tests ? p_test)
              AND (p_tube IS NULL OR p_tube = '' OR sr.rejected_tube = p_tube)
              AND (p_replacement_status IS NULL OR p_replacement_status = '' OR sr.replacement_sample_status::TEXT = p_replacement_status)
              AND (p_review_status IS NULL OR p_review_status = '' OR sr.supervisor_review_status::TEXT = p_review_status)
              AND (p_discard_status IS NULL OR p_discard_status = '' OR sr.discard_status::TEXT = p_discard_status)
            GROUP BY reason
            HAVING count(*) >= 5
          ) s
        ), 0)
      ) THEN COALESCE((
        SELECT jsonb_agg(jsonb_build_object('key', s.reason, 'value', public.statistics_count_cell(s.n)) ORDER BY s.reason)
        FROM (
          SELECT reason, count(*)::INTEGER AS n
          FROM public.sample_rejections sr
          CROSS JOIN LATERAL jsonb_array_elements_text(sr.rejection_reasons) AS reason
          WHERE sr.deleted_at IS NULL
            AND (p_date_from IS NULL OR sr.rejection_date >= p_date_from)
            AND (p_date_to IS NULL OR sr.rejection_date <= p_date_to)
            AND (p_department IS NULL OR p_department = '' OR sr.department_name = p_department)
            AND (p_reason IS NULL OR p_reason = '' OR sr.rejection_reasons ? p_reason)
            AND (p_test IS NULL OR p_test = '' OR sr.rejected_tests ? p_test)
            AND (p_tube IS NULL OR p_tube = '' OR sr.rejected_tube = p_tube)
            AND (p_replacement_status IS NULL OR p_replacement_status = '' OR sr.replacement_sample_status::TEXT = p_replacement_status)
            AND (p_review_status IS NULL OR p_review_status = '' OR sr.supervisor_review_status::TEXT = p_review_status)
            AND (p_discard_status IS NULL OR p_discard_status = '' OR sr.discard_status::TEXT = p_discard_status)
          GROUP BY reason
          HAVING count(*) >= 5
        ) s
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END,
    'byDepartment', CASE
      WHEN public.statistics_breakdown_publishable(
        v_total,
        COALESCE((
          SELECT sum(s.n)
          FROM (
            SELECT count(*)::INTEGER AS n
            FROM public.sample_rejections sr
            WHERE sr.deleted_at IS NULL
              AND (p_date_from IS NULL OR sr.rejection_date >= p_date_from)
              AND (p_date_to IS NULL OR sr.rejection_date <= p_date_to)
              AND (p_department IS NULL OR p_department = '' OR sr.department_name = p_department)
              AND (p_reason IS NULL OR p_reason = '' OR sr.rejection_reasons ? p_reason)
              AND (p_test IS NULL OR p_test = '' OR sr.rejected_tests ? p_test)
              AND (p_tube IS NULL OR p_tube = '' OR sr.rejected_tube = p_tube)
              AND (p_replacement_status IS NULL OR p_replacement_status = '' OR sr.replacement_sample_status::TEXT = p_replacement_status)
              AND (p_review_status IS NULL OR p_review_status = '' OR sr.supervisor_review_status::TEXT = p_review_status)
              AND (p_discard_status IS NULL OR p_discard_status = '' OR sr.discard_status::TEXT = p_discard_status)
            GROUP BY sr.department_name
            HAVING count(*) >= 5
          ) s
        ), 0)
      ) THEN COALESCE((
        SELECT jsonb_agg(jsonb_build_object('key', s.department_name, 'value', public.statistics_count_cell(s.n)) ORDER BY s.department_name)
        FROM (
          SELECT sr.department_name, count(*)::INTEGER AS n
          FROM public.sample_rejections sr
          WHERE sr.deleted_at IS NULL
            AND (p_date_from IS NULL OR sr.rejection_date >= p_date_from)
            AND (p_date_to IS NULL OR sr.rejection_date <= p_date_to)
            AND (p_department IS NULL OR p_department = '' OR sr.department_name = p_department)
            AND (p_reason IS NULL OR p_reason = '' OR sr.rejection_reasons ? p_reason)
            AND (p_test IS NULL OR p_test = '' OR sr.rejected_tests ? p_test)
            AND (p_tube IS NULL OR p_tube = '' OR sr.rejected_tube = p_tube)
            AND (p_replacement_status IS NULL OR p_replacement_status = '' OR sr.replacement_sample_status::TEXT = p_replacement_status)
            AND (p_review_status IS NULL OR p_review_status = '' OR sr.supervisor_review_status::TEXT = p_review_status)
            AND (p_discard_status IS NULL OR p_discard_status = '' OR sr.discard_status::TEXT = p_discard_status)
          GROUP BY sr.department_name
          HAVING count(*) >= 5
        ) s
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END,
    'byMonth', CASE
      WHEN public.statistics_breakdown_publishable(
        v_total,
        COALESCE((
          SELECT sum(s.n)
          FROM (
            SELECT count(*)::INTEGER AS n
            FROM public.sample_rejections sr
            WHERE sr.deleted_at IS NULL
              AND (p_date_from IS NULL OR sr.rejection_date >= p_date_from)
              AND (p_date_to IS NULL OR sr.rejection_date <= p_date_to)
              AND (p_department IS NULL OR p_department = '' OR sr.department_name = p_department)
              AND (p_reason IS NULL OR p_reason = '' OR sr.rejection_reasons ? p_reason)
              AND (p_test IS NULL OR p_test = '' OR sr.rejected_tests ? p_test)
              AND (p_tube IS NULL OR p_tube = '' OR sr.rejected_tube = p_tube)
              AND (p_replacement_status IS NULL OR p_replacement_status = '' OR sr.replacement_sample_status::TEXT = p_replacement_status)
              AND (p_review_status IS NULL OR p_review_status = '' OR sr.supervisor_review_status::TEXT = p_review_status)
              AND (p_discard_status IS NULL OR p_discard_status = '' OR sr.discard_status::TEXT = p_discard_status)
            GROUP BY to_char(sr.rejection_date, 'YYYY-MM')
            HAVING count(*) >= 5
          ) s
        ), 0)
      ) THEN COALESCE((
        SELECT jsonb_agg(jsonb_build_object('key', s.month_key, 'value', public.statistics_count_cell(s.n)) ORDER BY s.month_key)
        FROM (
          SELECT to_char(sr.rejection_date, 'YYYY-MM') AS month_key, count(*)::INTEGER AS n
          FROM public.sample_rejections sr
          WHERE sr.deleted_at IS NULL
            AND (p_date_from IS NULL OR sr.rejection_date >= p_date_from)
            AND (p_date_to IS NULL OR sr.rejection_date <= p_date_to)
            AND (p_department IS NULL OR p_department = '' OR sr.department_name = p_department)
            AND (p_reason IS NULL OR p_reason = '' OR sr.rejection_reasons ? p_reason)
            AND (p_test IS NULL OR p_test = '' OR sr.rejected_tests ? p_test)
            AND (p_tube IS NULL OR p_tube = '' OR sr.rejected_tube = p_tube)
            AND (p_replacement_status IS NULL OR p_replacement_status = '' OR sr.replacement_sample_status::TEXT = p_replacement_status)
            AND (p_review_status IS NULL OR p_review_status = '' OR sr.supervisor_review_status::TEXT = p_review_status)
            AND (p_discard_status IS NULL OR p_discard_status = '' OR sr.discard_status::TEXT = p_discard_status)
          GROUP BY to_char(sr.rejection_date, 'YYYY-MM')
          HAVING count(*) >= 5
        ) s
      ), '[]'::jsonb)
      ELSE '[]'::jsonb
    END,
    'filters', jsonb_build_object(
      'departments', COALESCE((SELECT jsonb_agg(d.v ORDER BY d.v) FROM (SELECT department_name AS v FROM public.sample_rejections WHERE deleted_at IS NULL GROUP BY department_name HAVING count(*) >= 5) d), '[]'::jsonb),
      'reasons', COALESCE((SELECT jsonb_agg(d.v ORDER BY d.v) FROM (SELECT reason AS v FROM public.sample_rejections sr CROSS JOIN LATERAL jsonb_array_elements_text(sr.rejection_reasons) AS reason WHERE sr.deleted_at IS NULL GROUP BY reason HAVING count(*) >= 5) d), '[]'::jsonb),
      'tests', COALESCE((SELECT jsonb_agg(d.v ORDER BY d.v) FROM (SELECT test_name AS v FROM public.sample_rejections sr CROSS JOIN LATERAL jsonb_array_elements_text(sr.rejected_tests) AS test_name WHERE sr.deleted_at IS NULL GROUP BY test_name HAVING count(*) >= 5) d), '[]'::jsonb),
      'tubes', COALESCE((SELECT jsonb_agg(d.v ORDER BY d.v) FROM (SELECT rejected_tube AS v FROM public.sample_rejections WHERE deleted_at IS NULL GROUP BY rejected_tube HAVING count(*) >= 5) d), '[]'::jsonb),
      'replacementStatuses', COALESCE((SELECT jsonb_agg(d.v ORDER BY d.v) FROM (SELECT replacement_sample_status::TEXT AS v FROM public.sample_rejections WHERE deleted_at IS NULL GROUP BY replacement_sample_status HAVING count(*) >= 5) d), '[]'::jsonb),
      'reviewStatuses', COALESCE((SELECT jsonb_agg(d.v ORDER BY d.v) FROM (SELECT supervisor_review_status::TEXT AS v FROM public.sample_rejections WHERE deleted_at IS NULL GROUP BY supervisor_review_status HAVING count(*) >= 5) d), '[]'::jsonb),
      'discardStatuses', COALESCE((SELECT jsonb_agg(d.v ORDER BY d.v) FROM (SELECT discard_status::TEXT AS v FROM public.sample_rejections WHERE deleted_at IS NULL GROUP BY discard_status HAVING count(*) >= 5) d), '[]'::jsonb)
    ),
    'safeguards', jsonb_build_object(
      'minimumCellSize', 5,
      'patientRowsReturned', FALSE,
      'drillDown', FALSE
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.statistics_count_cell(INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.statistics_breakdown_publishable(BIGINT, BIGINT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.critical_values_statistics(DATE, DATE, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sample_rejections_statistics(DATE, DATE, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.critical_values_statistics(DATE, DATE, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sample_rejections_statistics(DATE, DATE, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- Defense in depth: even if a restricted viewer later receives *.view, row SELECT stays denied.
DROP POLICY IF EXISTS critical_values_select ON public.critical_values;
CREATE POLICY critical_values_select ON public.critical_values
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND public.has_permission('critical_values.view')
    AND NOT public.has_permission('portal.restricted_viewer')
  );

DROP POLICY IF EXISTS sample_rejections_select ON public.sample_rejections;
CREATE POLICY sample_rejections_select ON public.sample_rejections
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND public.has_permission('sample_rejections.view')
    AND NOT public.has_permission('portal.restricted_viewer')
  );

-- Restricted viewers cannot download stored files, including copied object URLs.
DROP POLICY IF EXISTS storage_patient_documents_select ON storage.objects;
CREATE POLICY storage_patient_documents_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'patient-documents'
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
    AND (
      public.has_permission('critical_values.view')
      OR public.has_permission('sample_rejections.view')
    )
  );

DROP POLICY IF EXISTS storage_sop_select ON storage.objects;
CREATE POLICY storage_sop_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'sop-documents'
    AND public.has_permission('documents.view')
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
  );

DROP POLICY IF EXISTS storage_policy_select ON storage.objects;
CREATE POLICY storage_policy_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'policy-documents'
    AND public.has_permission('documents.view')
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
  );

DROP POLICY IF EXISTS storage_qc_select ON storage.objects;
CREATE POLICY storage_qc_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'qc-files'
    AND public.has_permission('qc.view')
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
  );

DROP POLICY IF EXISTS storage_maintenance_select ON storage.objects;
CREATE POLICY storage_maintenance_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'maintenance-records'
    AND public.has_permission('maintenance.view')
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
  );

DROP POLICY IF EXISTS storage_competency_select ON storage.objects;
CREATE POLICY storage_competency_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'competency-files'
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
    AND (
      public.has_permission('training.manage')
      OR (
        public.has_permission('training.view')
        AND name LIKE ('employees/' || COALESCE(public.current_employee_id()::TEXT, '') || '/%')
      )
    )
  );

DROP POLICY IF EXISTS storage_audit_select ON storage.objects;
CREATE POLICY storage_audit_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'audit-evidence'
    AND public.has_permission('audit.view')
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
  );

DROP POLICY IF EXISTS storage_fillable_forms_select ON storage.objects;
CREATE POLICY storage_fillable_forms_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'fillable-forms'
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
    AND (
      public.can_access_form_design()
      OR public.can_manage_form_responses()
      OR public.has_permission('forms.view')
      OR public.can_submit_forms()
    )
  );

DROP POLICY IF EXISTS storage_ppm_calibration_select ON storage.objects;
CREATE POLICY storage_ppm_calibration_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'ppm-calibration-files'
    AND public.has_permission('ppm_calibration.view')
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
  );

DROP POLICY IF EXISTS storage_certificates_select ON storage.objects;
CREATE POLICY storage_certificates_select ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'certificates'
    AND public.is_valid_storage_path(name)
    AND NOT public.has_permission('portal.restricted_viewer')
    AND (
      public.has_permission('training.manage')
      OR (
        public.has_permission('training.view')
        AND name LIKE ('employees/' || COALESCE(public.current_employee_id()::TEXT, '') || '/%')
      )
    )
  );
