# Read-only child policies and Form-Hema-024 viewing

This note documents migrations `079_read_only_child_policies_and_checklist_view.sql` and `080_inventory_lot_parent_delete_lock.sql`. It does not encrypt patient data and does not complete a compliance assessment.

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

Follow-up locked-record testing found a second hard-delete path: `inventory_reagent_lot_comparisons` still used `FOR ALL` with `inventory.manage`. An authorized writer could DELETE a parent study in any status, and result children disappeared through `ON DELETE CASCADE`.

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
| Inventory parent insert/update | `inventory.manage` |
| Inventory parent hard delete | denied; no `DELETE` policy |
| Checklist create | `qc.manage` |

Hard delete remains available only where the application already deleted rows: stain QC children, comparison samples, and inventory result rows. Comparison sections/results, mixing samples/results, CV levels/results, and inventory parent studies have no `DELETE` policy.

Child reparenting is blocked by trigger. Parent workflow locks remain in the command policies.

## Form-Hema-024 viewing

`loadAlinityChecklist` reads `alinity_qc_checklists` and does not call `ensure_alinity_qc_checklist`. A missing month shows an empty state. Users with `qc.manage` can use **Create Monthly Checklist**.

`ensure_alinity_qc_checklist` now requires `qc.manage`. Daily QC recording still calls that function from `placeRecordedAlinityRun` after an explicit QC save. Opening QC, Documents, changing month, refresh, or export does not create a month.

## Preview tests

Authenticated Preview checks live in `supabase/scripts/run_preview_policy_rls.py`, `supabase/scripts/run_preview_policy_followup.py`, and `supabase/scripts/run_preview_locked_delete.py`. They read gitignored `.env.local` and `.preview-e2e-credentials.local.json` and refuse to run unless the URL is the isolated Preview project.

The Preview `lab_manager` fixture is used only because live `read_only` lacks `comparison.view` and `cv_monitoring.view`. Permissions were taken from `get_my_permissions()`, not from the role name. It is not the final human View Only account.

## Deployment order and compatibility

Do not apply migrations 079 or 080 to Production until Preview review is complete and Production change is separately authorized.

Required order for a later authorized rollout:

1. Confirm the target database is still at migration 078, or at 079 if 080 is applied later.
2. Apply 079, then 080.
3. Verify command-specific child policies, inventory parent INSERT/UPDATE without DELETE, and `ensure_alinity_qc_checklist` requiring `qc.manage`.
4. Deploy the matching application commit that reads checklists without calling `ensure_alinity_qc_checklist`.

Compatibility:

| Application | Database | Result |
|---|---|---|
| Previous `main` build `b189abc` | 078 | Viewer DELETE and view-causes-create remain possible. |
| Previous `main` build `b189abc` | 079/080 | Checklist open calls `ensure_alinity_qc_checklist`. Users without `qc.manage` receive an authorization error, including for months that already exist, because the function checks `qc.manage` before returning an existing row. |
| This branch after checklist read fix | 078 | Viewing no longer creates months, but viewer DELETE remains possible until 079. |
| This branch after checklist read fix | 079/080 | Intended combination. Viewing is read-only. Viewer writes stay denied. Locked writer DELETE stays denied. |

The current Preview application does not hard-delete inventory parent studies, so it is compatible with 080.

## Safe recovery

Retain the corrected database authorization. Do not restore the previous `FOR ALL` policies. Do not restore `qc.view` checklist creation.

If the new application build fails after the database is hardened:

1. Keep 079 and 080 in place.
2. Redeploy the last application build that reads checklists without `ensure_alinity_qc_checklist`.
3. If that build is unavailable, disable the affected checklist screens or keep them unavailable until a forward fix is deployed.
4. Users without `qc.manage` must not be sent back to a client that calls `ensure_alinity_qc_checklist` on read.

If a later recovery migration is required, it must preserve viewer write and delete denial, keep `ensure_alinity_qc_checklist` on `qc.manage`, and keep locked-record DELETE denial. Restoring the 078 function body or the old `FOR ALL` policies is not an acceptable recovery.

This task does not implement or execute rollback.

## Production

Do not apply migrations 079 or 080 to Production until Preview review is complete.
