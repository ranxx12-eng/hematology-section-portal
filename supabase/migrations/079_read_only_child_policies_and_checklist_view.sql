-- ============================================================================
-- Migration 079: Command-specific child-table policies and read-only checklist viewing
-- Does NOT auto-apply. Apply only to the isolated Preview project until separately authorized.
-- Does not edit applied migrations, including 078.
-- ============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION public.stain_qc_parent_is_draft(p_sheet_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stain_qc_monthly_sheets s
    WHERE s.id = p_sheet_id
      AND s.deleted_at IS NULL
      AND s.status = 'draft'
  );
$$;

CREATE OR REPLACE FUNCTION public.comparison_study_parent_is_editable(p_study_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.comparison_studies s
    WHERE s.id = p_study_id
      AND s.deleted_at IS NULL
      AND s.archived_at IS NULL
      AND s.status IN ('draft', 'returned')
  );
$$;

CREATE OR REPLACE FUNCTION public.comparison_sample_parent_is_editable(p_sample_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.comparison_study_samples samp
    JOIN public.comparison_studies s ON s.id = samp.study_id
    WHERE samp.id = p_sample_id
      AND s.deleted_at IS NULL
      AND s.archived_at IS NULL
      AND s.status IN ('draft', 'returned')
  );
$$;

CREATE OR REPLACE FUNCTION public.comparison_mixing_sample_parent_is_editable(p_sample_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.comparison_mixing_samples samp
    JOIN public.comparison_studies s ON s.id = samp.study_id
    WHERE samp.id = p_sample_id
      AND s.deleted_at IS NULL
      AND s.archived_at IS NULL
      AND s.status IN ('draft', 'returned')
  );
$$;

CREATE OR REPLACE FUNCTION public.cv_monitoring_parent_is_editable(p_record_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.cv_monitoring_monthly_records r
    WHERE r.id = p_record_id
      AND r.deleted_at IS NULL
      AND r.archived_at IS NULL
      AND r.status IN ('draft', 'returned')
  );
$$;

CREATE OR REPLACE FUNCTION public.inventory_lot_parent_is_editable(p_comparison_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.inventory_reagent_lot_comparisons c
    WHERE c.id = p_comparison_id
      AND c.deleted_at IS NULL
      AND c.status IN ('draft', 'returned')
  );
$$;

CREATE OR REPLACE FUNCTION public.trg_prevent_child_reparent()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_NARGS < 1 THEN
    RAISE EXCEPTION 'Parent column was not configured';
  END IF;
  IF TG_OP = 'UPDATE' AND (to_jsonb(NEW) ->> TG_ARGV[0]) IS DISTINCT FROM (to_jsonb(OLD) ->> TG_ARGV[0]) THEN
    RAISE EXCEPTION 'Child rows cannot be moved to another parent';
  END IF;
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Stain QC child tables
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS stain_qc_daily_results_all ON public.stain_qc_daily_results;
DROP POLICY IF EXISTS stain_qc_daily_results_select ON public.stain_qc_daily_results;
DROP POLICY IF EXISTS stain_qc_daily_results_insert ON public.stain_qc_daily_results;
DROP POLICY IF EXISTS stain_qc_daily_results_update ON public.stain_qc_daily_results;
DROP POLICY IF EXISTS stain_qc_daily_results_delete ON public.stain_qc_daily_results;

CREATE POLICY stain_qc_daily_results_select ON public.stain_qc_daily_results
  FOR SELECT TO authenticated
  USING (public.has_permission('stain_qc.view'));
CREATE POLICY stain_qc_daily_results_insert ON public.stain_qc_daily_results
  FOR INSERT TO authenticated
  WITH CHECK (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );
CREATE POLICY stain_qc_daily_results_update ON public.stain_qc_daily_results
  FOR UPDATE TO authenticated
  USING (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  )
  WITH CHECK (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );
CREATE POLICY stain_qc_daily_results_delete ON public.stain_qc_daily_results
  FOR DELETE TO authenticated
  USING (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );

DROP POLICY IF EXISTS stain_qc_responsibility_all ON public.stain_qc_responsibility_entries;
DROP POLICY IF EXISTS stain_qc_responsibility_select ON public.stain_qc_responsibility_entries;
DROP POLICY IF EXISTS stain_qc_responsibility_insert ON public.stain_qc_responsibility_entries;
DROP POLICY IF EXISTS stain_qc_responsibility_update ON public.stain_qc_responsibility_entries;
DROP POLICY IF EXISTS stain_qc_responsibility_delete ON public.stain_qc_responsibility_entries;

CREATE POLICY stain_qc_responsibility_select ON public.stain_qc_responsibility_entries
  FOR SELECT TO authenticated
  USING (public.has_permission('stain_qc.view'));
CREATE POLICY stain_qc_responsibility_insert ON public.stain_qc_responsibility_entries
  FOR INSERT TO authenticated
  WITH CHECK (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );
CREATE POLICY stain_qc_responsibility_update ON public.stain_qc_responsibility_entries
  FOR UPDATE TO authenticated
  USING (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  )
  WITH CHECK (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );
CREATE POLICY stain_qc_responsibility_delete ON public.stain_qc_responsibility_entries
  FOR DELETE TO authenticated
  USING (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );

DROP POLICY IF EXISTS stain_qc_corrective_all ON public.stain_qc_corrective_actions;
DROP POLICY IF EXISTS stain_qc_corrective_select ON public.stain_qc_corrective_actions;
DROP POLICY IF EXISTS stain_qc_corrective_insert ON public.stain_qc_corrective_actions;
DROP POLICY IF EXISTS stain_qc_corrective_update ON public.stain_qc_corrective_actions;
DROP POLICY IF EXISTS stain_qc_corrective_delete ON public.stain_qc_corrective_actions;

CREATE POLICY stain_qc_corrective_select ON public.stain_qc_corrective_actions
  FOR SELECT TO authenticated
  USING (public.has_permission('stain_qc.view'));
CREATE POLICY stain_qc_corrective_insert ON public.stain_qc_corrective_actions
  FOR INSERT TO authenticated
  WITH CHECK (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );
CREATE POLICY stain_qc_corrective_update ON public.stain_qc_corrective_actions
  FOR UPDATE TO authenticated
  USING (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  )
  WITH CHECK (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );
CREATE POLICY stain_qc_corrective_delete ON public.stain_qc_corrective_actions
  FOR DELETE TO authenticated
  USING (
    (public.has_permission('stain_qc.record') OR public.is_system_admin())
    AND public.stain_qc_parent_is_draft(sheet_id)
  );

DROP TRIGGER IF EXISTS trg_stain_qc_daily_results_no_reparent ON public.stain_qc_daily_results;
CREATE TRIGGER trg_stain_qc_daily_results_no_reparent
  BEFORE UPDATE ON public.stain_qc_daily_results
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('sheet_id');

DROP TRIGGER IF EXISTS trg_stain_qc_responsibility_no_reparent ON public.stain_qc_responsibility_entries;
CREATE TRIGGER trg_stain_qc_responsibility_no_reparent
  BEFORE UPDATE ON public.stain_qc_responsibility_entries
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('sheet_id');

DROP TRIGGER IF EXISTS trg_stain_qc_corrective_no_reparent ON public.stain_qc_corrective_actions;
CREATE TRIGGER trg_stain_qc_corrective_no_reparent
  BEFORE UPDATE ON public.stain_qc_corrective_actions
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('sheet_id');

-- ---------------------------------------------------------------------------
-- Comparison study child tables
-- Hard delete is supported for samples. Sections and results are not deleted
-- directly by the application; sample deletion still cascades result rows.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS comparison_sections_all ON public.comparison_study_sections;
DROP POLICY IF EXISTS comparison_sections_select ON public.comparison_study_sections;
DROP POLICY IF EXISTS comparison_sections_insert ON public.comparison_study_sections;
DROP POLICY IF EXISTS comparison_sections_update ON public.comparison_study_sections;

CREATE POLICY comparison_sections_select ON public.comparison_study_sections
  FOR SELECT TO authenticated
  USING (public.has_permission('comparison.view'));
CREATE POLICY comparison_sections_insert ON public.comparison_study_sections
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  );
CREATE POLICY comparison_sections_update ON public.comparison_study_sections
  FOR UPDATE TO authenticated
  USING (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  )
  WITH CHECK (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  );

DROP POLICY IF EXISTS comparison_samples_all ON public.comparison_study_samples;
DROP POLICY IF EXISTS comparison_samples_select ON public.comparison_study_samples;
DROP POLICY IF EXISTS comparison_samples_insert ON public.comparison_study_samples;
DROP POLICY IF EXISTS comparison_samples_update ON public.comparison_study_samples;
DROP POLICY IF EXISTS comparison_samples_delete ON public.comparison_study_samples;

CREATE POLICY comparison_samples_select ON public.comparison_study_samples
  FOR SELECT TO authenticated
  USING (public.has_permission('comparison.view'));
CREATE POLICY comparison_samples_insert ON public.comparison_study_samples
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  );
CREATE POLICY comparison_samples_update ON public.comparison_study_samples
  FOR UPDATE TO authenticated
  USING (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  )
  WITH CHECK (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  );
CREATE POLICY comparison_samples_delete ON public.comparison_study_samples
  FOR DELETE TO authenticated
  USING (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  );

DROP POLICY IF EXISTS comparison_results_all ON public.comparison_study_results;
DROP POLICY IF EXISTS comparison_results_select ON public.comparison_study_results;
DROP POLICY IF EXISTS comparison_results_insert ON public.comparison_study_results;
DROP POLICY IF EXISTS comparison_results_update ON public.comparison_study_results;

CREATE POLICY comparison_results_select ON public.comparison_study_results
  FOR SELECT TO authenticated
  USING (public.has_permission('comparison.view'));
CREATE POLICY comparison_results_insert ON public.comparison_study_results
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.has_permission('comparison.review')
      OR public.is_system_admin()
    )
    AND public.comparison_sample_parent_is_editable(sample_id)
  );
CREATE POLICY comparison_results_update ON public.comparison_study_results
  FOR UPDATE TO authenticated
  USING (
    (
      (
        public.has_permission('comparison.create')
        OR public.has_permission('comparison.edit')
      )
      AND public.comparison_sample_parent_is_editable(sample_id)
    )
    OR public.has_permission('comparison.review')
    OR public.is_system_admin()
  )
  WITH CHECK (
    (
      (
        public.has_permission('comparison.create')
        OR public.has_permission('comparison.edit')
      )
      AND public.comparison_sample_parent_is_editable(sample_id)
    )
    OR public.has_permission('comparison.review')
    OR public.is_system_admin()
  );

DROP POLICY IF EXISTS comparison_mixing_samples_all ON public.comparison_mixing_samples;
DROP POLICY IF EXISTS comparison_mixing_samples_select ON public.comparison_mixing_samples;
DROP POLICY IF EXISTS comparison_mixing_samples_insert ON public.comparison_mixing_samples;
DROP POLICY IF EXISTS comparison_mixing_samples_update ON public.comparison_mixing_samples;

CREATE POLICY comparison_mixing_samples_select ON public.comparison_mixing_samples
  FOR SELECT TO authenticated
  USING (public.has_permission('comparison.view'));
CREATE POLICY comparison_mixing_samples_insert ON public.comparison_mixing_samples
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  );
CREATE POLICY comparison_mixing_samples_update ON public.comparison_mixing_samples
  FOR UPDATE TO authenticated
  USING (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  )
  WITH CHECK (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.is_system_admin()
    )
    AND public.comparison_study_parent_is_editable(study_id)
  );

DROP POLICY IF EXISTS comparison_mixing_results_all ON public.comparison_mixing_results;
DROP POLICY IF EXISTS comparison_mixing_results_select ON public.comparison_mixing_results;
DROP POLICY IF EXISTS comparison_mixing_results_insert ON public.comparison_mixing_results;
DROP POLICY IF EXISTS comparison_mixing_results_update ON public.comparison_mixing_results;

CREATE POLICY comparison_mixing_results_select ON public.comparison_mixing_results
  FOR SELECT TO authenticated
  USING (public.has_permission('comparison.view'));
CREATE POLICY comparison_mixing_results_insert ON public.comparison_mixing_results
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.has_permission('comparison.create')
      OR public.has_permission('comparison.edit')
      OR public.has_permission('comparison.review')
      OR public.is_system_admin()
    )
    AND public.comparison_mixing_sample_parent_is_editable(mixing_sample_id)
  );
CREATE POLICY comparison_mixing_results_update ON public.comparison_mixing_results
  FOR UPDATE TO authenticated
  USING (
    (
      (
        public.has_permission('comparison.create')
        OR public.has_permission('comparison.edit')
      )
      AND public.comparison_mixing_sample_parent_is_editable(mixing_sample_id)
    )
    OR public.has_permission('comparison.review')
    OR public.is_system_admin()
  )
  WITH CHECK (
    (
      (
        public.has_permission('comparison.create')
        OR public.has_permission('comparison.edit')
      )
      AND public.comparison_mixing_sample_parent_is_editable(mixing_sample_id)
    )
    OR public.has_permission('comparison.review')
    OR public.is_system_admin()
  );

DROP TRIGGER IF EXISTS trg_comparison_sections_no_reparent ON public.comparison_study_sections;
CREATE TRIGGER trg_comparison_sections_no_reparent
  BEFORE UPDATE ON public.comparison_study_sections
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('study_id');

DROP TRIGGER IF EXISTS trg_comparison_samples_no_reparent ON public.comparison_study_samples;
CREATE TRIGGER trg_comparison_samples_no_reparent
  BEFORE UPDATE ON public.comparison_study_samples
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('study_id');

DROP TRIGGER IF EXISTS trg_comparison_results_no_reparent ON public.comparison_study_results;
CREATE TRIGGER trg_comparison_results_no_reparent
  BEFORE UPDATE ON public.comparison_study_results
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('sample_id');

DROP TRIGGER IF EXISTS trg_comparison_mixing_samples_no_reparent ON public.comparison_mixing_samples;
CREATE TRIGGER trg_comparison_mixing_samples_no_reparent
  BEFORE UPDATE ON public.comparison_mixing_samples
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('study_id');

DROP TRIGGER IF EXISTS trg_comparison_mixing_results_no_reparent ON public.comparison_mixing_results;
CREATE TRIGGER trg_comparison_mixing_results_no_reparent
  BEFORE UPDATE ON public.comparison_mixing_results
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('mixing_sample_id');

-- ---------------------------------------------------------------------------
-- CV monitoring child tables. Application writes insert or update; it does not
-- hard-delete level or result rows.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS cv_levels_all ON public.cv_monitoring_levels;
DROP POLICY IF EXISTS cv_levels_select ON public.cv_monitoring_levels;
DROP POLICY IF EXISTS cv_levels_insert ON public.cv_monitoring_levels;
DROP POLICY IF EXISTS cv_levels_update ON public.cv_monitoring_levels;

CREATE POLICY cv_levels_select ON public.cv_monitoring_levels
  FOR SELECT TO authenticated
  USING (public.has_permission('cv_monitoring.view'));
CREATE POLICY cv_levels_insert ON public.cv_monitoring_levels
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.has_permission('cv_monitoring.create')
      OR public.has_permission('cv_monitoring.edit')
      OR public.is_system_admin()
    )
    AND public.cv_monitoring_parent_is_editable(monthly_record_id)
  );
CREATE POLICY cv_levels_update ON public.cv_monitoring_levels
  FOR UPDATE TO authenticated
  USING (
    (
      public.has_permission('cv_monitoring.create')
      OR public.has_permission('cv_monitoring.edit')
      OR public.is_system_admin()
    )
    AND public.cv_monitoring_parent_is_editable(monthly_record_id)
  )
  WITH CHECK (
    (
      public.has_permission('cv_monitoring.create')
      OR public.has_permission('cv_monitoring.edit')
      OR public.is_system_admin()
    )
    AND public.cv_monitoring_parent_is_editable(monthly_record_id)
  );

DROP POLICY IF EXISTS cv_results_all ON public.cv_monitoring_results;
DROP POLICY IF EXISTS cv_results_select ON public.cv_monitoring_results;
DROP POLICY IF EXISTS cv_results_insert ON public.cv_monitoring_results;
DROP POLICY IF EXISTS cv_results_update ON public.cv_monitoring_results;

CREATE POLICY cv_results_select ON public.cv_monitoring_results
  FOR SELECT TO authenticated
  USING (public.has_permission('cv_monitoring.view'));
CREATE POLICY cv_results_insert ON public.cv_monitoring_results
  FOR INSERT TO authenticated
  WITH CHECK (
    (
      public.has_permission('cv_monitoring.create')
      OR public.has_permission('cv_monitoring.edit')
      OR public.has_permission('cv_monitoring.review')
      OR public.is_system_admin()
    )
    AND public.cv_monitoring_parent_is_editable(monthly_record_id)
  );
CREATE POLICY cv_results_update ON public.cv_monitoring_results
  FOR UPDATE TO authenticated
  USING (
    (
      (
        public.has_permission('cv_monitoring.create')
        OR public.has_permission('cv_monitoring.edit')
      )
      AND public.cv_monitoring_parent_is_editable(monthly_record_id)
    )
    OR public.has_permission('cv_monitoring.review')
    OR public.is_system_admin()
  )
  WITH CHECK (
    (
      (
        public.has_permission('cv_monitoring.create')
        OR public.has_permission('cv_monitoring.edit')
      )
      AND public.cv_monitoring_parent_is_editable(monthly_record_id)
    )
    OR public.has_permission('cv_monitoring.review')
    OR public.is_system_admin()
  );

DROP TRIGGER IF EXISTS trg_cv_levels_no_reparent ON public.cv_monitoring_levels;
CREATE TRIGGER trg_cv_levels_no_reparent
  BEFORE UPDATE ON public.cv_monitoring_levels
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('monthly_record_id');

DROP TRIGGER IF EXISTS trg_cv_results_no_reparent ON public.cv_monitoring_results;
CREATE TRIGGER trg_cv_results_no_reparent
  BEFORE UPDATE ON public.cv_monitoring_results
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('monthly_record_id');

-- ---------------------------------------------------------------------------
-- Reagent lot-to-lot result rows. Form-Hema-022 replaces result rows by delete
-- and insert while the parent study is draft or returned.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS inventory_reagent_lot_results_all ON public.inventory_reagent_lot_comparison_results;
DROP POLICY IF EXISTS inventory_reagent_lot_results_select ON public.inventory_reagent_lot_comparison_results;
DROP POLICY IF EXISTS inventory_reagent_lot_results_insert ON public.inventory_reagent_lot_comparison_results;
DROP POLICY IF EXISTS inventory_reagent_lot_results_update ON public.inventory_reagent_lot_comparison_results;
DROP POLICY IF EXISTS inventory_reagent_lot_results_delete ON public.inventory_reagent_lot_comparison_results;

CREATE POLICY inventory_reagent_lot_results_select ON public.inventory_reagent_lot_comparison_results
  FOR SELECT TO authenticated
  USING (public.has_permission('inventory.view'));
CREATE POLICY inventory_reagent_lot_results_insert ON public.inventory_reagent_lot_comparison_results
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_permission('inventory.manage')
    AND public.inventory_lot_parent_is_editable(comparison_id)
  );
CREATE POLICY inventory_reagent_lot_results_update ON public.inventory_reagent_lot_comparison_results
  FOR UPDATE TO authenticated
  USING (
    public.has_permission('inventory.manage')
    AND public.inventory_lot_parent_is_editable(comparison_id)
  )
  WITH CHECK (
    public.has_permission('inventory.manage')
    AND public.inventory_lot_parent_is_editable(comparison_id)
  );
CREATE POLICY inventory_reagent_lot_results_delete ON public.inventory_reagent_lot_comparison_results
  FOR DELETE TO authenticated
  USING (
    public.has_permission('inventory.manage')
    AND public.inventory_lot_parent_is_editable(comparison_id)
  );

DROP TRIGGER IF EXISTS trg_inventory_lot_results_no_reparent ON public.inventory_reagent_lot_comparison_results;
CREATE TRIGGER trg_inventory_lot_results_no_reparent
  BEFORE UPDATE ON public.inventory_reagent_lot_comparison_results
  FOR EACH ROW EXECUTE FUNCTION public.trg_prevent_child_reparent('comparison_id');

-- ---------------------------------------------------------------------------
-- Form-Hema-024: viewing no longer creates a month. Creation requires qc.manage.
-- Existing daily QC recording may still create a missing month through this
-- function because that path is an explicit permitted write.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.ensure_alinity_qc_checklist(
  p_instrument_id UUID,
  p_year INTEGER,
  p_month INTEGER
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
  v_actor RECORD;
BEGIN
  IF NOT public.has_permission('qc.manage') THEN
    RAISE EXCEPTION 'Not authorized to create this checklist';
  END IF;
  IF p_year < 2000 OR p_year > 2100 OR p_month < 1 OR p_month > 12 THEN
    RAISE EXCEPTION 'Invalid checklist month';
  END IF;
  IF NOT public.is_alinity_checklist_instrument(p_instrument_id) THEN
    RAISE EXCEPTION 'This instrument does not use Form-Hema-024';
  END IF;
  SELECT id INTO v_id
  FROM public.alinity_qc_checklists
  WHERE instrument_id = p_instrument_id
    AND checklist_year = p_year
    AND checklist_month = p_month;
  IF v_id IS NOT NULL THEN
    RETURN v_id;
  END IF;
  SELECT * INTO v_actor FROM public.alinity_checklist_actor();
  PERFORM set_config('alinity_checklist.workflow', '1', true);
  INSERT INTO public.alinity_qc_checklists (instrument_id, checklist_year, checklist_month, created_by)
  VALUES (p_instrument_id, p_year, p_month, v_actor.actor_id)
  ON CONFLICT (instrument_id, checklist_year, checklist_month) DO NOTHING
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    SELECT id INTO v_id
    FROM public.alinity_qc_checklists
    WHERE instrument_id = p_instrument_id
      AND checklist_year = p_year
      AND checklist_month = p_month;
  END IF;
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.stain_qc_parent_is_draft(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.comparison_study_parent_is_editable(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.comparison_sample_parent_is_editable(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.comparison_mixing_sample_parent_is_editable(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cv_monitoring_parent_is_editable(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.inventory_lot_parent_is_editable(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.trg_prevent_child_reparent() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ensure_alinity_qc_checklist(UUID, INTEGER, INTEGER) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.stain_qc_parent_is_draft(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.comparison_study_parent_is_editable(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.comparison_sample_parent_is_editable(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.comparison_mixing_sample_parent_is_editable(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cv_monitoring_parent_is_editable(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.inventory_lot_parent_is_editable(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_alinity_qc_checklist(UUID, INTEGER, INTEGER) TO authenticated;

COMMIT;
