#!/usr/bin/env python3
"""Authenticated Preview RLS checks. Never prints secrets or tokens."""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PREVIEW_REF = 'kabfiqhnroxfpcevwtog'
PRODUCTION_REF = 'rrdedjnzqpgymoorvwio'

CHILD_TABLES = [
    {
        'table': 'stain_qc_corrective_actions',
        'id': '07900000-0000-4000-8000-000000000104',
        'viewer': 'readOnly',
        'writer': 'technologist',
        'update': {'comment': 'viewer-update'},
        'restore': {'comment': 'Synthetic corrective note'},
        'reparent': {'sheet_id': '07900000-0000-4000-8000-000000000111'},
        'insert': {
            'sheet_id': '07900000-0000-4000-8000-000000000101',
            'daily_result_id': '07900000-0000-4000-8000-000000000112',
            'form_code': 'Form-Hema-021',
            'criterion_key': 'pbf_spreading',
            'day_of_month': 1,
            'lot_number_snapshot': 'SYN-LOT-079-B',
            'comment': 'viewer-insert',
            'recorded_by': '07900000-0000-4000-8000-0000000000a1',
            'recorded_by_name': 'Preview Policy Read Only',
            'recorded_by_initials': 'PR',
        },
    },
    {
        'table': 'stain_qc_daily_results',
        'id': '07900000-0000-4000-8000-000000000102',
        'viewer': 'readOnly',
        'writer': 'technologist',
        'update': {'result_status': 'na'},
        'restore': {'result_status': 'acceptable'},
        'reparent': {'sheet_id': '07900000-0000-4000-8000-000000000111'},
        'insert': {
            'sheet_id': '07900000-0000-4000-8000-000000000101',
            'form_code': 'Form-Hema-021',
            'criterion_key': 'pbf_distribution_10x',
            'day_of_month': 2,
            'result_status': 'acceptable',
            'lot_number_snapshot': 'SYN-LOT-079',
            'recorded_by': '07900000-0000-4000-8000-0000000000a1',
            'recorded_by_name': 'Preview Policy Read Only',
            'recorded_by_initials': 'PR',
        },
    },
    {
        'table': 'stain_qc_responsibility_entries',
        'id': '07900000-0000-4000-8000-000000000103',
        'viewer': 'readOnly',
        'writer': 'technologist',
        'update': {'note': 'viewer-update'},
        'restore': {'note': None},
        'reparent': {'sheet_id': '07900000-0000-4000-8000-000000000111'},
        'insert': {
            'sheet_id': '07900000-0000-4000-8000-000000000101',
            'form_code': 'Form-Hema-021',
            'responsibility_type': 'slide_checked',
            'day_of_month': 2,
            'lot_number_snapshot': 'SYN-LOT-079',
            'recorded_by': '07900000-0000-4000-8000-0000000000a1',
            'recorded_by_name': 'Preview Policy Read Only',
            'recorded_by_initials': 'PR',
        },
    },
    {
        'table': 'comparison_study_sections',
        'id': '07900000-0000-4000-8000-000000000202',
        'viewer': 'moduleViewer',
        'writer': 'technologist',
        'update': {'completion_percentage': 50},
        'restore': {'completion_percentage': 0},
        'reparent': {'study_id': '07900000-0000-4000-8000-000000000221'},
        'insert': {
            'study_id': '07900000-0000-4000-8000-000000000201',
            'section': 'ESR',
            'completion_percentage': 0,
            'display_order': 1,
        },
    },
    {
        'table': 'comparison_study_results',
        'id': '07900000-0000-4000-8000-000000000204',
        'viewer': 'moduleViewer',
        'writer': 'technologist',
        'update': {'issue_observation': 'viewer-update'},
        'restore': {'issue_observation': None},
        'reparent': {'sample_id': '07900000-0000-4000-8000-000000000223'},
        'insert': {
            'sample_id': '07900000-0000-4000-8000-000000000203',
            'test_code': 'RBC',
            'test_name': 'RBC',
            'unit': 'x',
            'result_status': 'incomplete',
            'display_order': 1,
        },
    },
    {
        'table': 'comparison_study_samples',
        'id': '07900000-0000-4000-8000-000000000203',
        'viewer': 'moduleViewer',
        'writer': 'technologist',
        'update': {'sample_id': 'SYN-S1-EDIT'},
        'restore': {'sample_id': 'SYN-S1'},
        'reparent': {'study_id': '07900000-0000-4000-8000-000000000221'},
        'insert': {
            'study_id': '07900000-0000-4000-8000-000000000201',
            'section': 'CBC',
            'sample_id': 'SYN-S9',
            'display_order': 9,
        },
    },
    {
        'table': 'comparison_mixing_results',
        'id': '07900000-0000-4000-8000-000000000213',
        'viewer': 'moduleViewer',
        'writer': 'technologist',
        'update': {'first_result': 1.1},
        'restore': {'first_result': None},
        'reparent': {'mixing_sample_id': '07900000-0000-4000-8000-000000000212'},
        'insert': {
            'mixing_sample_id': '07900000-0000-4000-8000-000000000212',
            'test_code': 'APTT',
            'test_name': 'APTT',
            'unit': 'sec',
            'tae_percent_snapshot': 10,
            'display_order': 1,
        },
    },
    {
        'table': 'comparison_mixing_samples',
        'id': '07900000-0000-4000-8000-000000000212',
        'viewer': 'moduleViewer',
        'writer': 'technologist',
        'update': {'elapsed_minutes': 12},
        'restore': {'elapsed_minutes': None},
        'reparent': {'study_id': '07900000-0000-4000-8000-000000000221'},
        'insert': {
            'study_id': '07900000-0000-4000-8000-000000000211',
            'mode': 'open',
            'sample_number': 1,
            'display_order': 0,
        },
    },
    {
        'table': 'cv_monitoring_results',
        'id': '07900000-0000-4000-8000-000000000303',
        'viewer': 'moduleViewer',
        'writer': 'technologist',
        'update': {'current_mean': 1.23},
        'restore': {'current_mean': None},
        'reparent': {'monthly_record_id': '07900000-0000-4000-8000-000000000311'},
        'insert': {
            'monthly_record_id': '07900000-0000-4000-8000-000000000301',
            'level_id': '07900000-0000-4000-8000-000000000302',
            'analyte_code_snapshot': 'RBC',
            'analyte_name_snapshot': 'RBC',
            'display_order': 1,
        },
    },
    {
        'table': 'cv_monitoring_levels',
        'id': '07900000-0000-4000-8000-000000000302',
        'viewer': 'moduleViewer',
        'writer': 'technologist',
        'update': {'lot_number': 'VIEWER-LOT'},
        'restore': {'lot_number': None},
        'reparent': {'monthly_record_id': '07900000-0000-4000-8000-000000000311'},
        'insert': {
            'monthly_record_id': '07900000-0000-4000-8000-000000000301',
            'qc_level': 'P',
            'display_order': 1,
        },
    },
    {
        'table': 'inventory_reagent_lot_comparison_results',
        'id': '07900000-0000-4000-8000-000000000402',
        'viewer': 'readOnly',
        'writer': 'quality',
        'update': {'comment': 'viewer-update'},
        'restore': {'comment': 'synthetic-before'},
        'reparent': {'comparison_id': '07900000-0000-4000-8000-000000000411'},
        'insert': {
            'comparison_id': '07900000-0000-4000-8000-000000000401',
            'sample_number': 2,
            'display_order': 1,
            'comment': 'viewer-insert',
        },
    },
]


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


def request(url: str, key: str, token: str | None, method: str, path: str, body=None, extra_headers=None):
    headers = {
        'apikey': key,
        'Authorization': f'Bearer {token or key}',
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
    }
    if extra_headers:
        headers.update(extra_headers)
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


def select_row(url, key, token, table, row_id):
    status, payload = request(url, key, token, 'GET', f'/rest/v1/{table}?id=eq.{row_id}&select=*')
    if status != 200 or not isinstance(payload, list) or not payload:
        return status, 0, None
    return status, len(payload), payload[0]


def main() -> None:
    phase = sys.argv[1] if len(sys.argv) > 1 else 'before'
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
            'phase': phase,
            'timestamp_utc': stamp,
            'check': name,
            'role': role,
            'expected': expected,
            'actual': actual,
            'detail': detail,
        })

    for spec in CHILD_TABLES:
        table = spec['table']
        row_id = spec['id']
        viewer = spec['viewer']
        marker = next(iter(spec['restore']))
        status, count, row = select_row(url, key, tokens[viewer], table, row_id)
        if count != 1:
            record(
                f'{table} viewer SELECT',
                viewer,
                'visible',
                f'status={status},count={count}',
                {'count': count},
            )
            raise SystemExit(f'Fixture row for {table} was not visible to the viewer; refusing invalid mutation evidence')
        record(
            f'{table} viewer SELECT',
            viewer,
            'visible',
            'visible',
            {'count': count},
        )

        anon_status, anon_payload = request(url, key, None, 'GET', f'/rest/v1/{table}?id=eq.{row_id}&select=id')
        anon_denied = anon_status in (401, 403) or (anon_status == 200 and anon_payload == [])
        record(f'{table} anonymous SELECT', 'anon', 'denied', 'denied' if anon_denied else f'status={anon_status}', {'status': anon_status})

        insert_status, insert_payload = request(url, key, tokens[viewer], 'POST', f'/rest/v1/{table}', spec['insert'])
        insert_denied = insert_status in (401, 403) or (isinstance(insert_payload, dict) and insert_payload.get('code') == '42501')
        record(
            f'{table} viewer INSERT',
            viewer,
            'denied',
            'denied' if insert_denied else f'status={insert_status}',
            {'status': insert_status, 'code': insert_payload.get('code') if isinstance(insert_payload, dict) else None},
        )

        before_status, before_count, before_row = select_row(url, key, tokens[viewer], table, row_id)
        before_value = None if not before_row else before_row.get(marker)
        update_status, update_payload = request(url, key, tokens[viewer], 'PATCH', f'/rest/v1/{table}?id=eq.{row_id}', spec['update'])
        _, after_count, after_row = select_row(url, key, tokens[viewer], table, row_id)
        after_value = None if not after_row else after_row.get(marker)
        update_changed = after_value != before_value
        record(
            f'{table} viewer UPDATE',
            viewer,
            'denied-and-unchanged',
            'changed' if update_changed else 'unchanged',
            {'status': update_status, 'visible_before': before_count, 'visible_after': after_count},
        )
        if update_changed:
            request(url, key, tokens[spec['writer']], 'PATCH', f'/rest/v1/{table}?id=eq.{row_id}', spec['restore'])

        parent_field = next(iter(spec['reparent']))
        original_parent = None if not before_row else before_row.get(parent_field)
        reparent_status, _ = request(url, key, tokens[viewer], 'PATCH', f'/rest/v1/{table}?id=eq.{row_id}', spec['reparent'])
        _, _, reparent_row = select_row(url, key, tokens[viewer], table, row_id)
        current_parent = None if not reparent_row else reparent_row.get(parent_field)
        record(
            f'{table} viewer REPARENT',
            viewer,
            'denied-and-unchanged',
            'changed' if current_parent != original_parent else 'unchanged',
            {'status': reparent_status},
        )

        upsert_body = dict(spec['insert'])
        upsert_body['id'] = row_id
        upsert_status, upsert_payload = request(
            url, key, tokens[viewer], 'POST', f'/rest/v1/{table}', upsert_body,
            extra_headers={'Prefer': 'resolution=merge-duplicates,return=representation'},
        )
        _, _, upsert_row = select_row(url, key, tokens[viewer], table, row_id)
        upsert_value = None if not upsert_row else upsert_row.get(marker)
        record(
            f'{table} viewer UPSERT',
            viewer,
            'denied-and-unchanged',
            'changed' if upsert_row is None or upsert_value != before_value else 'unchanged',
            {'status': upsert_status, 'code': upsert_payload.get('code') if isinstance(upsert_payload, dict) else None},
        )

        delete_status, _ = request(url, key, tokens[viewer], 'DELETE', f'/rest/v1/{table}?id=eq.{row_id}')
        _, remaining, _ = select_row(url, key, tokens[viewer], table, row_id)
        record(
            f'{table} viewer DELETE',
            viewer,
            'denied-and-row-remains' if phase == 'after' else 'observe',
            'deleted' if remaining == 0 else 'remains',
            {'status': delete_status, 'remaining': remaining, 'visible_before_delete': after_count},
        )

    instrument = 'f242266b-479c-4f36-bad5-84af5bd16def'
    missing_year, missing_month = 2098, 2 if phase == 'before' else 3
    existing_status, existing_rows = request(
        url, key, tokens['readOnly'], 'GET',
        f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{instrument}&select=id,checklist_year,checklist_month,status',
    )
    record(
        'checklist viewer SELECT existing set',
        'readOnly',
        'allowed',
        f'status={existing_status}',
        {'count': len(existing_rows) if isinstance(existing_rows, list) else None},
    )

    ensure_status, ensure_payload = request(
        url, key, tokens['readOnly'], 'POST', '/rest/v1/rpc/ensure_alinity_qc_checklist',
        {'p_instrument_id': instrument, 'p_year': missing_year, 'p_month': missing_month},
    )
    created_status, created_rows = request(
        url, key, tokens['technologist'], 'GET',
        f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{instrument}&checklist_year=eq.{missing_year}&checklist_month=eq.{missing_month}&select=id',
    )
    created_count = len(created_rows) if isinstance(created_rows, list) else -1
    record(
        'viewer ensure missing checklist month',
        'readOnly',
        'denied-and-no-row' if phase == 'after' else 'observe',
        f'status={ensure_status}, rows={created_count}',
        {'status': ensure_status, 'created_count': created_count},
    )

    if phase == 'after':
        select_missing_status, select_missing_rows = request(
            url, key, tokens['readOnly'], 'GET',
            f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{instrument}&checklist_year=eq.2098&checklist_month=eq.4&select=id',
        )
        record(
            'viewer SELECT missing checklist month creates no row',
            'readOnly',
            'no-row',
            f'rows={len(select_missing_rows) if isinstance(select_missing_rows, list) else -1}',
            {'status': select_missing_status},
        )

        writer_update_status, _ = request(
            url, key, tokens['technologist'], 'PATCH',
            '/rest/v1/stain_qc_daily_results?id=eq.07900000-0000-4000-8000-000000000102',
            {'result_status': 'na'},
        )
        _, _, writer_row = select_row(url, key, tokens['technologist'], 'stain_qc_daily_results', '07900000-0000-4000-8000-000000000102')
        record(
            'writer UPDATE draft stain daily result',
            'technologist',
            'updated',
            'updated' if writer_row and writer_row.get('result_status') == 'na' else 'unchanged',
            {'status': writer_update_status},
        )
        request(
            url, key, tokens['technologist'], 'PATCH',
            '/rest/v1/stain_qc_daily_results?id=eq.07900000-0000-4000-8000-000000000102',
            {'result_status': 'acceptable'},
        )

        locked_status, _ = request(
            url, key, tokens['technologist'], 'PATCH',
            '/rest/v1/stain_qc_daily_results?id=eq.07900000-0000-4000-8000-000000000112',
            {'result_status': 'na'},
        )
        _, _, locked_row = select_row(url, key, tokens['technologist'], 'stain_qc_daily_results', '07900000-0000-4000-8000-000000000112')
        record(
            'writer UPDATE locked stain daily result',
            'technologist',
            'unchanged',
            'unchanged' if locked_row and locked_row.get('result_status') == 'acceptable' else 'changed',
            {'status': locked_status},
        )

        quality_status, _ = request(
            url, key, tokens['quality'], 'PATCH',
            '/rest/v1/inventory_reagent_lot_comparison_results?id=eq.07900000-0000-4000-8000-000000000402',
            {'comment': 'writer-update'},
        )
        _, _, quality_row = select_row(url, key, tokens['quality'], 'inventory_reagent_lot_comparison_results', '07900000-0000-4000-8000-000000000402')
        record(
            'writer UPDATE draft inventory result',
            'quality',
            'updated',
            'updated' if quality_row and quality_row.get('comment') == 'writer-update' else 'unchanged',
            {'status': quality_status},
        )
        request(
            url, key, tokens['quality'], 'PATCH',
            '/rest/v1/inventory_reagent_lot_comparison_results?id=eq.07900000-0000-4000-8000-000000000402',
            {'comment': 'synthetic-before'},
        )

        create_status, _ = request(
            url, key, tokens['technologist'], 'POST', '/rest/v1/rpc/ensure_alinity_qc_checklist',
            {'p_instrument_id': instrument, 'p_year': 2098, 'p_month': 5},
        )
        _, created_once = request(
            url, key, tokens['technologist'], 'GET',
            f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{instrument}&checklist_year=eq.2098&checklist_month=eq.5&select=id',
        )
        record(
            'authorized explicit checklist creation',
            'technologist',
            'created-once',
            f'status={create_status}, rows={len(created_once) if isinstance(created_once, list) else -1}',
            {'status': create_status},
        )

        from concurrent.futures import ThreadPoolExecutor
        def create_month():
            return request(
                url, key, tokens['technologist'], 'POST', '/rest/v1/rpc/ensure_alinity_qc_checklist',
                {'p_instrument_id': instrument, 'p_year': 2098, 'p_month': 6},
            )
        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(lambda _: create_month(), range(2)))
        _, concurrent_rows = request(
            url, key, tokens['technologist'], 'GET',
            f'/rest/v1/alinity_qc_checklists?instrument_id=eq.{instrument}&checklist_year=eq.2098&checklist_month=eq.6&select=id',
        )
        record(
            'concurrent authorized checklist creation',
            'technologist',
            'exactly-one',
            f'rows={len(concurrent_rows) if isinstance(concurrent_rows, list) else -1}',
            {'count': len(concurrent_rows) if isinstance(concurrent_rows, list) else None},
        )

    out = ROOT / 'tmp' / f'preview-policy-{phase}-results.json'
    out.write_text(json.dumps(results, indent=2) + '\n')
    print(f'wrote {out.name} checks={len(results)}')
    deleted = [r['check'] for r in results if r['check'].endswith('viewer DELETE') and r['actual'] == 'deleted']
    print('viewer_delete_successes=' + str(len(deleted)))
    for name in deleted:
        print('deleted:' + name)
    print(f'checklist_missing_rows={created_count}')
    print(f'checklist_ensure_status={ensure_status}')


if __name__ == '__main__':
    main()
