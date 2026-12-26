# Read-only child policies and Form-Hema-024 viewing

This note documents migration `079_read_only_child_policies_and_checklist_view.sql`. It does not encrypt patient data and does not complete a compliance assessment.

## Confirmed gap

Eleven child-table policies used `FOR ALL` with a view permission in `USING` and a write permission in `WITH CHECK`. PostgreSQL applies only `USING` to `DELETE`, so a viewer who could see a row could delete it. Authenticated table grants included `SELECT`, `INSERT`, `UPDATE`, and `DELETE`. `INSERT` and `UPDATE` were already denied for viewers by `WITH CHECK`.

Affected tables:

- `stain_qc_daily_results` / `stain_qc_daily_results_all`
- `stain_qc_responsibility_entries` / `stain_qc_responsibility_all`
- `stain_qc_corrective_actions` / `stain_qc_corrective_all`
- `comparison_study_sections` / `comparison_sections_all`
- `comparison_study_samples` / `comparison_samples_all`
- `comparison_study_results` / `comparison_results_all`
- `comparison_mixing_samples` / `comparison_mixing_samples_all`
- `comparison_mixing_results` / `comparison_mixing_results_all`
- `cv_monitoring_levels` / `cv_levels_all`
- `cv_monitoring_results` / `cv_results_all`
- `inventory_reagent_lot_comparison_results` / `inventory_reagent_lot_results_all`

Other live `FOR ALL` policies used manage permissions in both `USING` and `WITH CHECK`. Those were not classified as this finding.

## Permission mapping

| Operation | Permission |
|---|---|
| Stain QC select | `stain_qc.view` |
| Stain QC insert/update/delete | `stain_qc.record` and parent sheet `draft` |
| Comparison select | `comparison.view` |
| Comparison insert/update | `comparison.create` or `comparison.edit`, parent `draft` or `returned` |
| Comparison result update | writer path above, or `comparison.review` |
| Comparison sample delete | `comparison.create` or `comparison.edit`, parent editable |
| CV select | `cv_monitoring.view` |
| CV insert/update | `cv_monitoring.create` or `cv_monitoring.edit`, parent editable |
| CV result update | writer path above, or `cv_monitoring.review` |
| Inventory result select | `inventory.view` |
| Inventory result insert/update/delete | `inventory.manage` and parent `draft` or `returned` |
| Checklist create | `qc.manage` |

Hard delete remains available only where the application already deleted rows: stain QC children, comparison samples, and inventory result rows. Comparison sections/results, mixing samples/results, and CV levels/results have no `DELETE` policy.

Child reparenting is blocked by trigger. Parent workflow locks remain in the command policies.

## Form-Hema-024 viewing

`loadAlinityChecklist` reads `alinity_qc_checklists` and does not call `ensure_alinity_qc_checklist`. A missing month shows an empty state. Users with `qc.manage` can use **Create Monthly Checklist**.

`ensure_alinity_qc_checklist` now requires `qc.manage`. Daily QC recording still calls that function from `placeRecordedAlinityRun` after an explicit QC save. Opening QC, Documents, changing month, refresh, or export does not create a month.

## Preview tests

Authenticated Preview checks live in `supabase/scripts/run_preview_policy_rls.py` and `supabase/scripts/run_preview_policy_followup.py`. They read gitignored `.env.local` and `.preview-e2e-credentials.local.json` and refuse to run unless the URL is the isolated Preview project.

The Preview `lab_manager` fixture is used only because live `read_only` lacks `comparison.view` and `cv_monitoring.view`. It is not the final human View Only account.

## Production

Do not apply migration 079 to Production until Preview review is complete. Rollback is to restore the previous `FOR ALL` policies and the previous `ensure_alinity_qc_checklist` body from migration 078, then drop the new command policies, helper functions, and reparent triggers.
