# Restricted viewer statistics

The Production account named `viewers` is intended to use the `restricted_viewer` role after a later authorized Production release. This Preview change does not reassign that Production account.

## Access model

- `read_only` grants are unchanged.
- `restricted_viewer` copies the live `read_only` grants and adds:
  - `portal.restricted_viewer`
  - `critical_values.statistics`
  - `sample_rejections.statistics`
- `critical_values.view` and `sample_rejections.view` are not granted.
- Row `SELECT` on `critical_values` and `sample_rejections` also requires that the caller does not have `portal.restricted_viewer`.

## Aggregation safeguards

- Statistics RPCs are `SECURITY DEFINER` and check the statistics permission before reading rows.
- Responses contain counts, percentages inputs, department/status/reason buckets, monthly trends, and filter lists only.
- Patient names, MRNs, accession numbers, comments, and other row fields are not selected into the response.
- Any total or bucket with a count below 5 is omitted or returned as `{ "suppressed": true }` with no count.
- If a breakdown omits small groups and the unpublished residual is between 1 and 4, the entire breakdown is withheld so the residual cannot be recovered by subtracting visible buckets from the total.
- Filter options are limited to values that appear in at least 5 records.
- There is no drill-down, search, tooltip, or record URL for individual patients.
- Opening the statistics pages calls read-only RPCs and does not insert or update clinical records.

## Export controls

- In-app Print, Export, Download, PDF, Excel, and CSV actions are hidden for `portal.restricted_viewer`.
- Client download helpers refuse to run when that permission is present.
- Fillable-form source and completed PDF routes, sample-identifier routes, and storage `SELECT` policies deny restricted viewers.
- Browser print and screenshots cannot be prevented reliably and are outside this control.
