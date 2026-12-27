-- Synthetic Preview fixtures for locked-record DELETE tests. No patient identifiers.
BEGIN;

DELETE FROM public.inventory_reagent_lot_comparison_results
WHERE comparison_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.inventory_reagent_lot_comparisons
WHERE id::text LIKE '07910000-0000-4000-8000-%';

DELETE FROM public.cv_monitoring_results
WHERE monthly_record_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.cv_monitoring_levels
WHERE monthly_record_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.cv_monitoring_monthly_records
WHERE id::text LIKE '07910000-0000-4000-8000-%';

DELETE FROM public.comparison_mixing_results
WHERE mixing_sample_id IN (
  SELECT id FROM public.comparison_mixing_samples WHERE study_id::text LIKE '07910000-0000-4000-8000-%'
);
DELETE FROM public.comparison_mixing_samples WHERE study_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.comparison_study_results
WHERE sample_id IN (
  SELECT id FROM public.comparison_study_samples WHERE study_id::text LIKE '07910000-0000-4000-8000-%'
);
DELETE FROM public.comparison_study_samples WHERE study_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.comparison_study_sections WHERE study_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.comparison_studies WHERE id::text LIKE '07910000-0000-4000-8000-%';

DELETE FROM public.stain_qc_corrective_actions WHERE sheet_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.stain_qc_responsibility_entries WHERE sheet_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.stain_qc_daily_results WHERE sheet_id::text LIKE '07910000-0000-4000-8000-%';
DELETE FROM public.stain_qc_monthly_sheets WHERE id::text LIKE '07910000-0000-4000-8000-%';

INSERT INTO public.stain_qc_monthly_sheets (
  id, sheet_number, form_code, form_title, stain_name, lot_number, expiry_date, sheet_month, sheet_year, status
) VALUES
  ('07910000-0000-4000-8000-000000000101', 'SYN-STAIN-0791-D', 'Form-Hema-021', 'Synthetic stain QC draft', 'Synthetic stain', 'SYN-LOT-0791-D', '2027-12-31', 1, 2097, 'draft'),
  ('07910000-0000-4000-8000-000000000102', 'SYN-STAIN-0791-S', 'Form-Hema-021', 'Synthetic stain QC submitted', 'Synthetic stain', 'SYN-LOT-0791-S', '2027-12-31', 2, 2097, 'submitted'),
  ('07910000-0000-4000-8000-000000000103', 'SYN-STAIN-0791-R', 'Form-Hema-021', 'Synthetic stain QC reviewed', 'Synthetic stain', 'SYN-LOT-0791-R', '2027-12-31', 3, 2097, 'reviewed'),
  ('07910000-0000-4000-8000-000000000104', 'SYN-STAIN-0791-A', 'Form-Hema-021', 'Synthetic stain QC approved', 'Synthetic stain', 'SYN-LOT-0791-A', '2027-12-31', 4, 2097, 'approved');

INSERT INTO public.stain_qc_daily_results (
  id, sheet_id, form_code, criterion_key, day_of_month, result_status, lot_number_snapshot,
  recorded_by, recorded_by_name, recorded_by_initials
) VALUES
  ('07910000-0000-4000-8000-000000000201', '07910000-0000-4000-8000-000000000101', 'Form-Hema-021', 'pbf_spreading', 1, 'not_acceptable', 'SYN-LOT-0791-D', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000202', '07910000-0000-4000-8000-000000000102', 'Form-Hema-021', 'pbf_spreading', 1, 'not_acceptable', 'SYN-LOT-0791-S', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000203', '07910000-0000-4000-8000-000000000103', 'Form-Hema-021', 'pbf_spreading', 1, 'not_acceptable', 'SYN-LOT-0791-R', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000204', '07910000-0000-4000-8000-000000000104', 'Form-Hema-021', 'pbf_spreading', 1, 'not_acceptable', 'SYN-LOT-0791-A', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT');

INSERT INTO public.stain_qc_responsibility_entries (
  id, sheet_id, form_code, responsibility_type, day_of_month, lot_number_snapshot,
  recorded_by, recorded_by_name, recorded_by_initials
) VALUES
  ('07910000-0000-4000-8000-000000000301', '07910000-0000-4000-8000-000000000101', 'Form-Hema-021', 'slide_prepared', 1, 'SYN-LOT-0791-D', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000302', '07910000-0000-4000-8000-000000000102', 'Form-Hema-021', 'slide_prepared', 1, 'SYN-LOT-0791-S', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000303', '07910000-0000-4000-8000-000000000103', 'Form-Hema-021', 'slide_prepared', 1, 'SYN-LOT-0791-R', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000304', '07910000-0000-4000-8000-000000000104', 'Form-Hema-021', 'slide_prepared', 1, 'SYN-LOT-0791-A', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT');

INSERT INTO public.stain_qc_corrective_actions (
  id, sheet_id, daily_result_id, form_code, criterion_key, day_of_month, lot_number_snapshot, comment,
  recorded_by, recorded_by_name, recorded_by_initials
) VALUES
  ('07910000-0000-4000-8000-000000000401', '07910000-0000-4000-8000-000000000101', '07910000-0000-4000-8000-000000000201', 'Form-Hema-021', 'pbf_spreading', 1, 'SYN-LOT-0791-D', 'Synthetic corrective draft', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000402', '07910000-0000-4000-8000-000000000102', '07910000-0000-4000-8000-000000000202', 'Form-Hema-021', 'pbf_spreading', 1, 'SYN-LOT-0791-S', 'Synthetic corrective submitted', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000403', '07910000-0000-4000-8000-000000000103', '07910000-0000-4000-8000-000000000203', 'Form-Hema-021', 'pbf_spreading', 1, 'SYN-LOT-0791-R', 'Synthetic corrective reviewed', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT'),
  ('07910000-0000-4000-8000-000000000404', '07910000-0000-4000-8000-000000000104', '07910000-0000-4000-8000-000000000204', 'Form-Hema-021', 'pbf_spreading', 1, 'SYN-LOT-0791-A', 'Synthetic corrective approved', '02400000-0000-4000-8000-0000000000a1', 'Preview Technologist', 'PT');

INSERT INTO public.comparison_studies (id, study_number, study_type, study_title, status, archived_at)
VALUES
  ('07910000-0000-4000-8000-000000000501', 'SYN-CMP-0791-D', 'standard_comparison', 'Synthetic comparison draft', 'draft', NULL),
  ('07910000-0000-4000-8000-000000000502', 'SYN-CMP-0791-RET', 'standard_comparison', 'Synthetic comparison returned', 'returned', NULL),
  ('07910000-0000-4000-8000-000000000503', 'SYN-CMP-0791-SUB', 'standard_comparison', 'Synthetic comparison submitted', 'submitted', NULL),
  ('07910000-0000-4000-8000-000000000504', 'SYN-CMP-0791-PR', 'standard_comparison', 'Synthetic comparison pending review', 'pending_review', NULL),
  ('07910000-0000-4000-8000-000000000505', 'SYN-CMP-0791-PA', 'standard_comparison', 'Synthetic comparison pending approval', 'pending_approval', NULL),
  ('07910000-0000-4000-8000-000000000506', 'SYN-CMP-0791-AP', 'standard_comparison', 'Synthetic comparison approved', 'approved', NULL),
  ('07910000-0000-4000-8000-000000000507', 'SYN-CMP-0791-RJ', 'standard_comparison', 'Synthetic comparison rejected', 'rejected', NULL),
  ('07910000-0000-4000-8000-000000000508', 'SYN-CMP-0791-AR', 'standard_comparison', 'Synthetic comparison archived', 'archived', NOW()),
  ('07910000-0000-4000-8000-000000000511', 'SYN-MIX-0791-D', 'open_close_mixing', 'Synthetic mixing draft', 'draft', NULL),
  ('07910000-0000-4000-8000-000000000512', 'SYN-MIX-0791-AP', 'open_close_mixing', 'Synthetic mixing approved', 'approved', NULL);

INSERT INTO public.comparison_study_sections (id, study_id, section, completion_percentage, display_order)
VALUES
  ('07910000-0000-4000-8000-000000000601', '07910000-0000-4000-8000-000000000501', 'CBC', 0, 0),
  ('07910000-0000-4000-8000-000000000606', '07910000-0000-4000-8000-000000000506', 'CBC', 0, 0);

INSERT INTO public.comparison_study_samples (id, study_id, section, sample_id, display_order)
VALUES
  ('07910000-0000-4000-8000-000000000701', '07910000-0000-4000-8000-000000000501', 'CBC', 'SYN-0791-D', 0),
  ('07910000-0000-4000-8000-000000000702', '07910000-0000-4000-8000-000000000502', 'CBC', 'SYN-0791-RET', 0),
  ('07910000-0000-4000-8000-000000000703', '07910000-0000-4000-8000-000000000503', 'CBC', 'SYN-0791-SUB', 0),
  ('07910000-0000-4000-8000-000000000704', '07910000-0000-4000-8000-000000000504', 'CBC', 'SYN-0791-PR', 0),
  ('07910000-0000-4000-8000-000000000705', '07910000-0000-4000-8000-000000000505', 'CBC', 'SYN-0791-PA', 0),
  ('07910000-0000-4000-8000-000000000706', '07910000-0000-4000-8000-000000000506', 'CBC', 'SYN-0791-AP', 0),
  ('07910000-0000-4000-8000-000000000707', '07910000-0000-4000-8000-000000000507', 'CBC', 'SYN-0791-RJ', 0),
  ('07910000-0000-4000-8000-000000000708', '07910000-0000-4000-8000-000000000508', 'CBC', 'SYN-0791-AR', 0);

INSERT INTO public.comparison_study_results (
  id, sample_id, test_definition_id, test_code, test_name, unit, result_status, display_order
) VALUES
  ('07910000-0000-4000-8000-000000000801', '07910000-0000-4000-8000-000000000701', '2ee73a4e-f97d-4091-b91c-5d67c06162f3', 'WBC', 'WBC', 'x10^3/uL', 'incomplete', 0),
  ('07910000-0000-4000-8000-000000000806', '07910000-0000-4000-8000-000000000706', '2ee73a4e-f97d-4091-b91c-5d67c06162f3', 'WBC', 'WBC', 'x10^3/uL', 'incomplete', 0);

INSERT INTO public.comparison_mixing_samples (id, study_id, mode, sample_number, display_order)
VALUES
  ('07910000-0000-4000-8000-000000000711', '07910000-0000-4000-8000-000000000511', 'close', 1, 0),
  ('07910000-0000-4000-8000-000000000712', '07910000-0000-4000-8000-000000000512', 'close', 1, 0);

INSERT INTO public.comparison_mixing_results (
  id, mixing_sample_id, test_code, test_name, unit, tae_percent_snapshot, display_order
) VALUES
  ('07910000-0000-4000-8000-000000000811', '07910000-0000-4000-8000-000000000711', 'PT', 'PT', 'sec', 10, 0),
  ('07910000-0000-4000-8000-000000000812', '07910000-0000-4000-8000-000000000712', 'PT', 'PT', 'sec', 10, 0);

INSERT INTO public.cv_monitoring_monthly_records (
  id, monitoring_number, instrument_id, instrument_name_snapshot, current_month, current_year, previous_month, previous_year, status
) VALUES
  ('07910000-0000-4000-8000-000000000901', 'SYN-CV-0791-D', 'f242266b-479c-4f36-bad5-84af5bd16def', 'Alinity HQ1147', 3, 2097, 2, 2097, 'draft'),
  ('07910000-0000-4000-8000-000000000902', 'SYN-CV-0791-AP', 'f242266b-479c-4f36-bad5-84af5bd16def', 'Alinity HQ1147', 4, 2097, 3, 2097, 'approved');

INSERT INTO public.cv_monitoring_levels (id, monthly_record_id, qc_level, display_order)
VALUES
  ('07910000-0000-4000-8000-000000000911', '07910000-0000-4000-8000-000000000901', 'N', 0),
  ('07910000-0000-4000-8000-000000000912', '07910000-0000-4000-8000-000000000902', 'N', 0);

INSERT INTO public.cv_monitoring_results (
  id, monthly_record_id, level_id, analyte_code_snapshot, analyte_name_snapshot, display_order
) VALUES
  ('07910000-0000-4000-8000-000000000921', '07910000-0000-4000-8000-000000000901', '07910000-0000-4000-8000-000000000911', 'WBC', 'WBC', 0),
  ('07910000-0000-4000-8000-000000000922', '07910000-0000-4000-8000-000000000902', '07910000-0000-4000-8000-000000000912', 'WBC', 'WBC', 0);

INSERT INTO public.inventory_reagent_lot_comparisons (
  id, study_number, status, reagent_name, old_lot_number, new_lot_number
) VALUES
  ('07910000-0000-4000-8000-000000000a01', 'SYN-LOT-0791-D', 'draft', 'Synthetic reagent', 'OLD-0791-D', 'NEW-0791-D'),
  ('07910000-0000-4000-8000-000000000a02', 'SYN-LOT-0791-RET', 'returned', 'Synthetic reagent', 'OLD-0791-RET', 'NEW-0791-RET'),
  ('07910000-0000-4000-8000-000000000a03', 'SYN-LOT-0791-SUB', 'submitted', 'Synthetic reagent', 'OLD-0791-SUB', 'NEW-0791-SUB'),
  ('07910000-0000-4000-8000-000000000a04', 'SYN-LOT-0791-PR', 'pending_review', 'Synthetic reagent', 'OLD-0791-PR', 'NEW-0791-PR'),
  ('07910000-0000-4000-8000-000000000a05', 'SYN-LOT-0791-PA', 'pending_approval', 'Synthetic reagent', 'OLD-0791-PA', 'NEW-0791-PA'),
  ('07910000-0000-4000-8000-000000000a06', 'SYN-LOT-0791-AP', 'approved', 'Synthetic reagent', 'OLD-0791-AP', 'NEW-0791-AP'),
  ('07910000-0000-4000-8000-000000000a07', 'SYN-LOT-0791-RJ', 'rejected', 'Synthetic reagent', 'OLD-0791-RJ', 'NEW-0791-RJ');

INSERT INTO public.inventory_reagent_lot_comparison_results (
  id, comparison_id, sample_number, display_order, comment
) VALUES
  ('07910000-0000-4000-8000-000000000b01', '07910000-0000-4000-8000-000000000a01', 1, 0, 'synthetic-draft'),
  ('07910000-0000-4000-8000-000000000b02', '07910000-0000-4000-8000-000000000a02', 1, 0, 'synthetic-returned'),
  ('07910000-0000-4000-8000-000000000b03', '07910000-0000-4000-8000-000000000a03', 1, 0, 'synthetic-submitted'),
  ('07910000-0000-4000-8000-000000000b04', '07910000-0000-4000-8000-000000000a04', 1, 0, 'synthetic-pending-review'),
  ('07910000-0000-4000-8000-000000000b05', '07910000-0000-4000-8000-000000000a05', 1, 0, 'synthetic-pending-approval'),
  ('07910000-0000-4000-8000-000000000b06', '07910000-0000-4000-8000-000000000a06', 1, 0, 'synthetic-approved'),
  ('07910000-0000-4000-8000-000000000b07', '07910000-0000-4000-8000-000000000a07', 1, 0, 'synthetic-rejected');

COMMIT;
