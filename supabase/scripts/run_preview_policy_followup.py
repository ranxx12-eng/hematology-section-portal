#!/usr/bin/env python3
"""Follow-up authenticated Preview checks. Never prints secrets or tokens."""
from __future__ import annotations

import json
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PREVIEW_REF = 'kabfiqhnroxfpcevwtog'
PRODUCTION_REF = 'rrdedjnzqpgymoorvwio'
INSTRUMENT = 'f242266b-479c-4f36-bad5-84af5bd16def'
EXISTING_YEAR, EXISTING_MONTH = 2098, 5
MISSING_MONTHS = (7, 8, 9)


def load_env() -> dict[str, str]:
    values: dict[str, str] = {}
    for line in (ROOT / '.env.local').read_text().splitlines():
        if not line or line.startswith('#') or '=' not in line:
            continue
        key, value = line.split('=', 1)
        values[key] = value
    url = values.get('NEXT_PUBLIC_SUPABASE_URL', '')
    if PRODUCTION_REF in url or PREVIEW_REF not in url:
        raise SystemExit('Refusing to run: local env is not isolated Preview')
    return values


def load_accounts() -> dict[str, dict]:
    creds = json.loads((ROOT / '.preview-e2e-credentials.local.json').read_text())
    accounts = {}
    accounts.update(creds.get('formHema024', {}).get('accounts', {}))
    accounts.update(creds.get('policyFix', {}).get('accounts', {}))
    return accounts


def request(url: str, key: str, token: str | None, method: str, path: str, body=None):
    headers = {
        'apikey': key,
        'Authorization': f'Bearer {token or key}',
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
    }
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(url + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode()
            parsed = json.loads(raw) if raw else None
            return resp.status, parsed
    except urllib.error.HTTPError as err:
        raw = err.read().decode()
        try:
            parsed = json.loads(raw) if raw else None
        except json.JSONDecodeError:
            parsed = {'message': raw[:200]}
        return err.code, parsed


def sign_in(url: str, key: str, email: str, password: str) -> str:
    status, payload = request(
        url, key, None, 'POST', '/auth/v1/token?grant_type=password',
        {'email': email, 'password': password},
    )
    if status != 200 or not isinstance(payload, dict) or not payload.get('access_token'):
        raise SystemExit(f'Sign-in failed with status {status}')
    return payload['access_token']


def denied(status: int, payload) -> bool:
    if status in (401, 403, 400):
        return True
    if isinstance(payload, dict) and payload.get('code') in {'42501', 'P0001'}:
        return True
    return False


def main() -> None:
    env = load_env()
    url = env['NEXT_PUBLIC_SUPABASE_URL'].rstrip('/')
    key = env['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY']
    accounts = load_accounts()
    tokens = {
        'readOnly': sign_in(url, key, accounts['readOnly']['email'], accounts['readOnly']['password']),
        'moduleViewer': sign_in(url, key, accounts['moduleViewer']['email'], accounts['moduleViewer']['password']),
        'technologist': sign_in(url, key, accounts['technologist']['email'], accounts['technologist']['password']),
        'quality': sign_in(url, key, accounts['quality']['email'], accounts['quality']['password']),
    }
    results = []
    stamp = datetime.now(timezone.utc).isoformat()

    def record(name, role, expected, actual, detail):
        results.append({
            'phase': 'after-followup',
            'timestamp_utc': stamp,
            'check': name,
            'role': role,
            'expected': expected,
            'actual': actual,
            'detail': detail,
        })

    _, before_rows = request(
        url, key, tokens['technologist'], 'GET',
        f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{INSTRUMENT}&checklist_year=eq.{EXISTING_YEAR}&checklist_month=eq.{EXISTING_MONTH}&select=id,status,comment,updated_at',
    )
    if not isinstance(before_rows, list) or len(before_rows) != 1:
        raise SystemExit('Existing synthetic checklist month 2098-05 was not uniquely visible')
    before = before_rows[0]
    checklist_id = before['id']

    view_status, view_rows = request(
        url, key, tokens['readOnly'], 'GET',
        f'/rest/v1/alinity_qc_checklists?id=eq.{checklist_id}&select=id,status,comment,updated_at',
    )
    record(
        'opening existing checklist is visible to viewer',
        'readOnly',
        'visible',
        'visible' if view_status == 200 and isinstance(view_rows, list) and len(view_rows) == 1 else f'status={view_status}',
        {'status': view_status},
    )

    _, after_rows = request(
        url, key, tokens['technologist'], 'GET',
        f'/rest/v1/alinity_qc_checklists?id=eq.{checklist_id}&select=id,status,comment,updated_at',
    )
    after = after_rows[0] if isinstance(after_rows, list) and after_rows else {}
    unchanged = (
        after.get('status') == before.get('status')
        and after.get('comment') == before.get('comment')
        and after.get('updated_at') == before.get('updated_at')
    )
    record(
        'opening existing checklist does not change domain fields',
        'readOnly',
        'unchanged',
        'unchanged' if unchanged else 'changed',
        {'status_before': before.get('status'), 'status_after': after.get('status')},
    )

    _, count_before = request(
        url, key, tokens['technologist'], 'GET',
        f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{INSTRUMENT}&checklist_year=eq.2098&select=id,checklist_month',
    )
    before_count = len(count_before) if isinstance(count_before, list) else -1
    for month in MISSING_MONTHS:
        request(
            url, key, tokens['readOnly'], 'GET',
            f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{INSTRUMENT}&checklist_year=eq.2098&checklist_month=eq.{month}&select=id',
        )
        request(
            url, key, tokens['readOnly'], 'GET',
            f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{INSTRUMENT}&select=id,checklist_year,checklist_month,status',
        )
    _, count_after = request(
        url, key, tokens['technologist'], 'GET',
        f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{INSTRUMENT}&checklist_year=eq.2098&select=id,checklist_month',
    )
    after_count = len(count_after) if isinstance(count_after, list) else -1
    record(
        'month navigation SELECT creates no checklist row',
        'readOnly',
        'unchanged-count',
        'unchanged-count' if before_count == after_count and before_count >= 0 else f'before={before_count}, after={after_count}',
        {'before': before_count, 'after': after_count},
    )

    rpc_cases = [
        ('viewer ensure existing checklist', 'ensure_alinity_qc_checklist', {
            'p_instrument_id': INSTRUMENT, 'p_year': EXISTING_YEAR, 'p_month': EXISTING_MONTH,
        }),
        ('viewer set checklist comment', 'set_alinity_qc_checklist_comment', {
            'p_checklist_id': checklist_id, 'p_comment': 'viewer-comment',
        }),
        ('viewer review checklist', 'review_alinity_qc_checklist', {'p_checklist_id': checklist_id}),
        ('viewer sign checklist', 'sign_alinity_qc_checklist_supervisor', {'p_checklist_id': checklist_id}),
        ('viewer reopen checklist', 'reopen_alinity_qc_checklist', {
            'p_checklist_id': checklist_id, 'p_reason': 'viewer-reopen',
        }),
        ('viewer associate run', 'associate_alinity_qc_run', {
            'p_checklist_id': checklist_id, 'p_day': 1, 'p_run_slot': 'run_1',
            'p_qc_batch_id': '07900000-0000-4000-8000-000000000999',
        }),
    ]
    for name, rpc, body in rpc_cases:
        status, payload = request(url, key, tokens['readOnly'], 'POST', f'/rest/v1/rpc/{rpc}', body)
        record(name, 'readOnly', 'denied', 'denied' if denied(status, payload) else f'status={status}', {'status': status})

    _, comment_rows = request(
        url, key, tokens['technologist'], 'GET',
        f'/rest/v1/alinity_qc_checklists?id=eq.{checklist_id}&select=comment,status,updated_at',
    )
    comment_after = comment_rows[0] if isinstance(comment_rows, list) and comment_rows else {}
    record(
        'viewer checklist RPCs leave existing month unchanged',
        'readOnly',
        'unchanged',
        'unchanged' if comment_after.get('comment') == before.get('comment') and comment_after.get('status') == before.get('status') else 'changed',
        {'status': comment_after.get('status')},
    )

    insert_status, insert_payload = request(
        url, key, tokens['technologist'], 'POST', '/rest/v1/stain_qc_daily_results',
        {
            'sheet_id': '07900000-0000-4000-8000-000000000101',
            'form_code': 'Form-Hema-021',
            'criterion_key': 'pbf_distribution_10x',
            'day_of_month': 3,
            'result_status': 'acceptable',
            'lot_number_snapshot': 'SYN-LOT-079',
            'recorded_by': accounts['technologist']['id'],
            'recorded_by_name': 'Preview Technologist',
            'recorded_by_initials': 'PT',
        },
    )
    record(
        'writer INSERT draft stain daily result',
        'technologist',
        'created',
        'created' if insert_status in (200, 201) else f'status={insert_status}',
        {'status': insert_status, 'code': insert_payload.get('code') if isinstance(insert_payload, dict) else None},
    )

    submit_status, submit_payload = request(
        url, key, tokens['technologist'], 'POST', '/rest/v1/rpc/stain_qc_transition_workflow',
        {'p_sheet_id': '07900000-0000-4000-8000-000000000101', 'p_action': 'submit'},
    )
    record(
        'writer submit draft stain sheet',
        'technologist',
        'submitted',
        'submitted' if submit_status in (200, 201) else f'status={submit_status}',
        {'status': submit_status},
    )

    self_status, self_payload = request(
        url, key, tokens['technologist'], 'POST', '/rest/v1/rpc/stain_qc_transition_workflow',
        {'p_sheet_id': '07900000-0000-4000-8000-000000000101', 'p_action': 'review'},
    )
    record(
        'performer cannot independently review own stain sheet',
        'technologist',
        'denied',
        'denied' if denied(self_status, self_payload) else f'status={self_status}',
        {'status': self_status},
    )

    review_status, review_payload = request(
        url, key, tokens['quality'], 'POST', '/rest/v1/rpc/stain_qc_transition_workflow',
        {'p_sheet_id': '07900000-0000-4000-8000-000000000101', 'p_action': 'review'},
    )
    record(
        'independent reviewer can review submitted stain sheet',
        'quality',
        'reviewed',
        'reviewed' if review_status in (200, 201) else f'status={review_status}',
        {'status': review_status},
    )

    locked_status, _ = request(
        url, key, tokens['technologist'], 'PATCH',
        '/rest/v1/stain_qc_daily_results?id=eq.07900000-0000-4000-8000-000000000102',
        {'result_status': 'na'},
    )
    _, locked_rows = request(
        url, key, tokens['technologist'], 'GET',
        '/rest/v1/stain_qc_daily_results?id=eq.07900000-0000-4000-8000-000000000102&select=result_status',
    )
    locked_value = locked_rows[0]['result_status'] if isinstance(locked_rows, list) and locked_rows else None
    record(
        'reviewed stain sheet remains locked for writer UPDATE',
        'technologist',
        'unchanged',
        'unchanged' if locked_value == 'acceptable' else f'value={locked_value}',
        {'status': locked_status, 'value': locked_value},
    )

    out = ROOT / 'tmp' / 'preview-policy-followup-results.json'
    out.write_text(json.dumps(results, indent=2) + '\n')
    print(f'wrote {out.name} checks={len(results)}')
    fails = [r for r in results if r['actual'] not in {r['expected'], 'visible', 'unchanged', 'denied', 'created', 'submitted', 'reviewed', 'unchanged-count'}]
    # Print each check outcome without secrets.
    for row in results:
        print(f"{row['role']:13} {row['actual']:20} {row['check']}")
    unexpected = [r['check'] for r in results if r['actual'] != r['expected'] and not (
        r['expected'] == 'visible' and r['actual'] == 'visible'
    )]
    # expected values already match actual labels used above
    unexpected = [r['check'] for r in results if r['actual'] != r['expected']]
    print('unexpected=' + str(len(unexpected)))
    for name in unexpected:
        print('fail:' + name)


if __name__ == '__main__':
    main()
