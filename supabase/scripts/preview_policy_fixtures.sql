-- Synthetic Preview fixtures for policy tests. No patient identifiers.
BEGIN;

DELETE FROM public.inventory_reagent_lot_comparison_results WHERE id IN (
  '07900000-0000-4000-8000-000000000402',
  '07900000-0000-4000-8000-000000000412'
);
DELETE FROM public.inventory_reagent_lot_comparisons WHERE id IN (
  '07900000-0000-4000-8000-000000000401',
  '07900000-0000-4000-8000-000000000411'
);
DELETE FROM public.cv_monitoring_results WHERE monthly_record_id IN (
  '07900000-0000-4000-8000-000000000301',
  '07900000-0000-4000-8000-000000000311'
);
DELETE FROM public.cv_monitoring_levels WHERE monthly_record_id IN (
  '07900000-0000-4000-8000-000000000301',
  '07900000-0000-4000-8000-000000000311'
);
DELETE FROM public.cv_monitoring_monthly_records WHERE id IN (
  '07900000-0000-4000-8000-000000000301',
  '07900000-0000-4000-8000-000000000311'
);
DELETE FROM public.comparison_mixing_results WHERE mixing_sample_id IN (
  SELECT id FROM public.comparison_mixing_samples WHERE study_id IN (
    '07900000-0000-4000-8000-000000000201',
    '07900000-0000-4000-8000-000000000211',
    '07900000-0000-4000-8000-000000000221'
  )
);
DELETE FROM public.comparison_mixing_samples WHERE study_id IN (
  '07900000-0000-4000-8000-000000000201',
  '07900000-0000-4000-8000-000000000211',
  '07900000-0000-4000-8000-000000000221'
);
DELETE FROM public.comparison_study_results WHERE sample_id IN (
  SELECT id FROM public.comparison_study_samples WHERE study_id IN (
    '07900000-0000-4000-8000-000000000201',
    '07900000-0000-4000-8000-000000000211',
    '07900000-0000-4000-8000-000000000221'
  )
);
DELETE FROM public.comparison_study_samples WHERE study_id IN (
  '07900000-0000-4000-8000-000000000201',
  '07900000-0000-4000-8000-000000000211',
  '07900000-0000-4000-8000-000000000221'
);
DELETE FROM public.comparison_study_sections WHERE study_id IN (
  '07900000-0000-4000-8000-000000000201',
  '07900000-0000-4000-8000-000000000211',
  '07900000-0000-4000-8000-000000000221'
);
DELETE FROM public.comparison_studies WHERE id IN (
  '07900000-0000-4000-8000-000000000201',
  '07900000-0000-4000-8000-000000000211',
  '07900000-0000-4000-8000-000000000221'
);
DELETE FROM public.stain_qc_corrective_actions WHERE sheet_id IN (
  '07900000-0000-4000-8000-000000000101',
  '07900000-0000-4000-8000-000000000111'
);
DELETE FROM public.stain_qc_responsibility_entries WHERE sheet_id IN (
  '07900000-0000-4000-8000-000000000101',
  '07900000-0000-4000-8000-000000000111'
);
DELETE FROM public.stain_qc_daily_results WHERE sheet_id IN (
  '07900000-0000-4000-8000-000000000101',
  '07900000-0000-4000-8000-000000000111'
);
DELETE FROM public.stain_qc_monthly_sheets WHERE id IN (
  '07900000-0000-4000-8000-000000000101',
  '07900000-0000-4000-8000-000000000111'
);

INSERT INTO public.stain_qc_monthly_sheets (
  id, sheet_number, form_code, form_title, stain_name, lot_number, expiry_date, sheet_month, sheet_year, status
) VALUES
  ('07900000-0000-4000-8000-000000000101', 'SYN-STAIN-079-A', 'Form-Hema-021', 'Synthetic stain QC', 'Synthetic stain', 'SYN-LOT-079', '2027-12-31', 1, 2099, 'draft'),
  ('07900000-0000-4000-8000-000000000111', 'SYN-STAIN-079-B', 'Form-Hema-021', 'Synthetic stain QC locked', 'Synthetic stain', 'SYN-LOT-079-B', '2027-12-31', 2, 2099, 'approved');

INSERT INTO public.stain_qc_daily_results (
  id, sheet_id, form_code, criterion_key, day_of_month, result_status, lot_number_snapshot,
  recorded_by, recorded_by_name, recorded_by_initials
) VALUES
  ('07900000-0000-4000-8000-000000000102', '07900000-0000-4000-8000-000000000101', 'Form-Hema-021', 'pbf_spreading', 1, 'acceptable', 'SYN-LOT-079',
   '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07900000-0000-4000-8000-000000000112', '07900000-0000-4000-8000-000000000111', 'Form-Hema-021', 'pbf_spreading', 1, 'acceptable', 'SYN-LOT-079-B',
   '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT');

INSERT INTO public.stain_qc_responsibility_entries (
  id, sheet_id, form_code, responsibility_type, day_of_month, lot_number_snapshot,
  recorded_by, recorded_by_name, recorded_by_initials
) VALUES (
  '07900000-0000-4000-8000-000000000103', '07900000-0000-4000-8000-000000000101', 'Form-Hema-021', 'slide_prepared', 1, 'SYN-LOT-079',
  '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'
);

INSERT INTO public.stain_qc_corrective_actions (
  id, sheet_id, daily_result_id, form_code, criterion_key, day_of_month, lot_number_snapshot, comment,
  recorded_by, recorded_by_name, recorded_by_initials
) VALUES (
  '07900000-0000-4000-8000-000000000104', '07900000-0000-4000-8000-000000000101', '07900000-0000-4000-8000-000000000102',
  'Form-Hema-021', 'pbf_spreading', 1, 'SYN-LOT-079', 'Synthetic corrective note',
  '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'
);

INSERT INTO public.comparison_studies (id, study_number, study_type, study_title, status)
VALUES
  ('07900000-0000-4000-8000-000000000201', 'SYN-CMP-079-A', 'standard_comparison', 'Synthetic comparison', 'draft'),
  ('07900000-0000-4000-8000-000000000211', 'SYN-MIX-079-A', 'open_close_mixing', 'Synthetic mixing', 'draft'),
  ('07900000-0000-4000-8000-000000000221', 'SYN-CMP-079-B', 'standard_comparison', 'Synthetic comparison locked', 'approved');

INSERT INTO public.comparison_study_sections (id, study_id, section, completion_percentage, display_order)
VALUES ('07900000-0000-4000-8000-000000000202', '07900000-0000-4000-8000-000000000201', 'CBC', 0, 0);

INSERT INTO public.comparison_study_samples (id, study_id, section, sample_id, display_order)
VALUES
  ('07900000-0000-4000-8000-000000000203', '07900000-0000-4000-8000-000000000201', 'CBC', 'SYN-S1', 0),
  ('07900000-0000-4000-8000-000000000223', '07900000-0000-4000-8000-000000000221', 'CBC', 'SYN-S2', 0);

INSERT INTO public.comparison_study_results (
  id, sample_id, test_definition_id, test_code, test_name, unit, result_status, display_order
) VALUES (
  '07900000-0000-4000-8000-000000000204', '07900000-0000-4000-8000-000000000203',
  '2ee73a4e-f97d-4091-b91c-5d67c06162f3', 'WBC', 'WBC', 'x10^3/uL', 'incomplete', 0
);

INSERT INTO public.comparison_mixing_samples (id, study_id, mode, sample_number, display_order)
VALUES ('07900000-0000-4000-8000-000000000212', '07900000-0000-4000-8000-000000000211', 'close', 1, 0);

INSERT INTO public.comparison_mixing_results (
  id, mixing_sample_id, test_code, test_name, unit, tae_percent_snapshot, display_order
) VALUES (
  '07900000-0000-4000-8000-000000000213', '07900000-0000-4000-8000-000000000212', 'PT', 'PT', 'sec', 10, 0
);

INSERT INTO public.cv_monitoring_monthly_records (
  id, monitoring_number, instrument_id, instrument_name_snapshot, current_month, current_year, previous_month, previous_year, status
) VALUES
  ('07900000-0000-4000-8000-000000000301', 'SYN-CV-079-A', 'f242266b-479c-4f36-bad5-84af5bd16def', 'Alinity HQ1147', 1, 2099, 12, 2098, 'draft'),
  ('07900000-0000-4000-8000-000000000311', 'SYN-CV-079-B', 'f242266b-479c-4f36-bad5-84af5bd16def', 'Alinity HQ1147', 2, 2099, 1, 2099, 'approved');

INSERT INTO public.cv_monitoring_levels (id, monthly_record_id, qc_level, display_order)
VALUES
  ('07900000-0000-4000-8000-000000000302', '07900000-0000-4000-8000-000000000301', 'N', 0),
  ('07900000-0000-4000-8000-000000000312', '07900000-0000-4000-8000-000000000311', 'N', 0);

INSERT INTO public.cv_monitoring_results (
  id, monthly_record_id, level_id, analyte_code_snapshot, analyte_name_snapshot, display_order
) VALUES (
  '07900000-0000-4000-8000-000000000303', '07900000-0000-4000-8000-000000000301',
  '07900000-0000-4000-8000-000000000302', 'WBC', 'WBC', 0
);

INSERT INTO public.inventory_reagent_lot_comparisons (
  id, study_number, status, reagent_name, old_lot_number, new_lot_number
) VALUES
  ('07900000-0000-4000-8000-000000000401', 'SYN-LOT-079-A', 'draft', 'Synthetic reagent', 'OLD-079', 'NEW-079'),
  ('07900000-0000-4000-8000-000000000411', 'SYN-LOT-079-B', 'approved', 'Synthetic reagent', 'OLD-079-B', 'NEW-079-B');

INSERT INTO public.inventory_reagent_lot_comparison_results (
  id, comparison_id, sample_number, display_order, comment
) VALUES
  ('07900000-0000-4000-8000-000000000402', '07900000-0000-4000-8000-000000000401', 1, 0, 'synthetic-before'),
  ('07900000-0000-4000-8000-000000000412', '07900000-0000-4000-8000-000000000411', 1, 0, 'synthetic-locked');

COMMIT;
