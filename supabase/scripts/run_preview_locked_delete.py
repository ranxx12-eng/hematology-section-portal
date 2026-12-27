#!/usr/bin/env python3
"""Authenticated Preview locked-record DELETE checks. Never prints secrets or tokens."""
from __future__ import annotations

import base64
import json
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
PREVIEW_REF = 'kabfiqhnroxfpcevwtog'
PRODUCTION_REF = 'rrdedjnzqpgymoorvwio'
OUT = ROOT / 'tmp' / 'read-only-policy-evidence' / 'followup-locked-delete-results.json'

RELEVANT_PERMISSIONS = [
    'stain_qc.view', 'stain_qc.record', 'stain_qc.review', 'stain_qc.approve',
    'comparison.view', 'comparison.create', 'comparison.edit', 'comparison.review',
    'comparison.approve', 'comparison.archive',
    'cv_monitoring.view', 'cv_monitoring.create', 'cv_monitoring.edit',
    'cv_monitoring.review', 'cv_monitoring.approve', 'cv_monitoring.archive',
    'inventory.view', 'inventory.manage',
    'qc.view', 'qc.manage',
    'records.delete', 'records.restore',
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


def jwt_role(token: str) -> str | None:
    payload = token.split('.')[1]
    padded = payload + '=' * (-len(payload) % 4)
    claims = json.loads(base64.urlsafe_b64decode(padded.encode()))
    role = claims.get('role')
    return role if isinstance(role, str) else None


def select_row(url, key, token, table, row_id):
    status, payload = request(url, key, token, 'GET', f'/rest/v1/{table}?id=eq.{row_id}&select=*')
    if status != 200 or not isinstance(payload, list) or not payload:
        return status, 0, None
    return status, len(payload), payload[0]


def admin_query(sql: str):
    proc = subprocess.run(
        ['supabase', 'db', 'query', '--linked', '--output', 'json', sql],
        cwd=ROOT,
        check=False,
        capture_output=True,
        text=True,
    )
    if proc.returncode != 0:
        raise SystemExit(f'Admin verification query failed: {proc.stderr[-300:]}')
    text = proc.stdout
    start = text.find('{')
    end = text.rfind('}')
    if start < 0 or end < 0:
        raise SystemExit('Admin verification query returned no JSON')
    payload = json.loads(text[start:end + 1])
    return payload.get('rows', [])


SNAPSHOT_SQL = """
SELECT 'stain_qc_monthly_sheets' AS table_name, id::text AS id, status::text AS status
FROM public.stain_qc_monthly_sheets WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'stain_qc_daily_results', id::text, NULL FROM public.stain_qc_daily_results WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'stain_qc_responsibility_entries', id::text, NULL FROM public.stain_qc_responsibility_entries WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'stain_qc_corrective_actions', id::text, NULL FROM public.stain_qc_corrective_actions WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'comparison_studies', id::text, status::text FROM public.comparison_studies WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'comparison_study_sections', id::text, NULL FROM public.comparison_study_sections WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'comparison_study_samples', id::text, NULL FROM public.comparison_study_samples WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'comparison_study_results', id::text, NULL FROM public.comparison_study_results WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'comparison_mixing_samples', id::text, NULL FROM public.comparison_mixing_samples WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'comparison_mixing_results', id::text, NULL FROM public.comparison_mixing_results WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'cv_monitoring_monthly_records', id::text, status::text FROM public.cv_monitoring_monthly_records WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'cv_monitoring_levels', id::text, NULL FROM public.cv_monitoring_levels WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'cv_monitoring_results', id::text, NULL FROM public.cv_monitoring_results WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'inventory_reagent_lot_comparisons', id::text, status::text FROM public.inventory_reagent_lot_comparisons WHERE id::text LIKE '07910000-0000-4000-8000-%'
UNION ALL
SELECT 'inventory_reagent_lot_comparison_results', id::text, NULL FROM public.inventory_reagent_lot_comparison_results WHERE id::text LIKE '07910000-0000-4000-8000-%'
"""


def snapshot_map() -> dict[tuple[str, str], dict]:
    rows = admin_query(SNAPSHOT_SQL)
    mapped = {}
    for row in rows:
        mapped[(row['table_name'], row['id'])] = row
    return mapped


def admin_exists(snapshot: dict, table: str, row_id: str) -> dict:
    exists = (table, row_id) in snapshot
    return {'exists': exists, 'count': 1 if exists else 0}


def admin_parent_status(snapshot: dict, table: str, row_id: str) -> str | None:
    row = snapshot.get((table, row_id))
    if not row:
        return None
    return row.get('status')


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
    now_utc = datetime.now(timezone.utc)
    now_riyadh = now_utc.astimezone(ZoneInfo('Asia/Riyadh'))
    results = []
    permissions = {}

    def record(entry: dict) -> None:
        results.append(entry)

    for name, token in tokens.items():
        perm_status, perm_payload = request(url, key, token, 'POST', '/rest/v1/rpc/get_my_permissions', {})
        admin_status, admin_payload = request(url, key, token, 'POST', '/rest/v1/rpc/is_system_admin', {})
        codes = sorted(perm_payload) if perm_status == 200 and isinstance(perm_payload, list) else []
        permissions[name] = {
            'jwt_role': jwt_role(token),
            'ordinary_authenticated_user': jwt_role(token) == 'authenticated',
            'is_system_admin': admin_payload if admin_status == 200 else {'status': admin_status, 'payload': admin_payload},
            'service_role_privileges': jwt_role(token) == 'service_role',
            'permission_rpc_status': perm_status,
            'effective_permissions': codes,
            'relevant_permissions': {code: code in codes for code in RELEVANT_PERMISSIONS},
        }

    writer_checks = [
        ('technologist', 'stain_qc.record'),
        ('technologist', 'comparison.edit'),
        ('quality', 'inventory.manage'),
        ('technologist', 'cv_monitoring.edit'),
    ]
    for actor, perm in writer_checks:
        record({
            'check': f'{actor} has {perm}',
            'actor': actor,
            'expected': 'present',
            'actual': 'present' if permissions[actor]['relevant_permissions'].get(perm) else 'absent',
            'pass': permissions[actor]['relevant_permissions'].get(perm) is True,
        })

    cases = []

    stain_statuses = [
        ('draft', '07910000-0000-4000-8000-000000000101', '07910000-0000-4000-8000-000000000201',
         '07910000-0000-4000-8000-000000000301', '07910000-0000-4000-8000-000000000401', True),
        ('submitted', '07910000-0000-4000-8000-000000000102', '07910000-0000-4000-8000-000000000202',
         '07910000-0000-4000-8000-000000000302', '07910000-0000-4000-8000-000000000402', False),
        ('reviewed', '07910000-0000-4000-8000-000000000103', '07910000-0000-4000-8000-000000000203',
         '07910000-0000-4000-8000-000000000303', '07910000-0000-4000-8000-000000000403', False),
        ('approved', '07910000-0000-4000-8000-000000000104', '07910000-0000-4000-8000-000000000204',
         '07910000-0000-4000-8000-000000000304', '07910000-0000-4000-8000-000000000404', False),
    ]
    for status, sheet_id, daily_id, resp_id, corr_id, editable in stain_statuses:
        expected = 'deleted' if editable else 'unchanged'
        enforcement = (
            'stain_qc_corrective_delete requires stain_qc.record and draft parent'
            if not editable else
            'positive control: draft parent DELETE policy allows stain_qc.record'
        )
        cases.append({
            'table': 'stain_qc_corrective_actions', 'id': corr_id, 'parent_table': 'stain_qc_monthly_sheets',
            'parent_id': sheet_id, 'parent_status': status, 'actor': 'technologist',
            'expected': expected, 'enforcement': enforcement, 'path': 'direct_child_delete',
        })
        cases.append({
            'table': 'stain_qc_responsibility_entries', 'id': resp_id, 'parent_table': 'stain_qc_monthly_sheets',
            'parent_id': sheet_id, 'parent_status': status, 'actor': 'technologist',
            'expected': expected,
            'enforcement': (
                'stain_qc_responsibility_delete requires stain_qc.record and draft parent'
                if not editable else
                'positive control: draft parent DELETE policy allows stain_qc.record'
            ),
            'path': 'direct_child_delete',
        })
        cases.append({
            'table': 'stain_qc_daily_results', 'id': daily_id, 'parent_table': 'stain_qc_monthly_sheets',
            'parent_id': sheet_id, 'parent_status': status, 'actor': 'technologist',
            'expected': expected,
            'enforcement': (
                'stain_qc_daily_results_delete requires stain_qc.record and draft parent'
                if not editable else
                'positive control: draft parent DELETE policy allows stain_qc.record'
            ),
            'path': 'direct_child_delete',
        })
        cases.append({
            'table': 'stain_qc_monthly_sheets', 'id': sheet_id, 'parent_table': 'stain_qc_monthly_sheets',
            'parent_id': sheet_id, 'parent_status': status, 'actor': 'technologist',
            'expected': 'unchanged',
            'enforcement': 'no DELETE policy on stain_qc_monthly_sheets; cascade children must remain',
            'path': 'parent_cascade_delete',
            'child_checks': [
                ('stain_qc_daily_results', daily_id),
                ('stain_qc_responsibility_entries', resp_id),
                ('stain_qc_corrective_actions', corr_id),
            ],
        })

    comparison_statuses = [
        ('draft', '07910000-0000-4000-8000-000000000501', '07910000-0000-4000-8000-000000000701', True),
        ('returned', '07910000-0000-4000-8000-000000000502', '07910000-0000-4000-8000-000000000702', True),
        ('submitted', '07910000-0000-4000-8000-000000000503', '07910000-0000-4000-8000-000000000703', False),
        ('pending_review', '07910000-0000-4000-8000-000000000504', '07910000-0000-4000-8000-000000000704', False),
        ('pending_approval', '07910000-0000-4000-8000-000000000505', '07910000-0000-4000-8000-000000000705', False),
        ('approved', '07910000-0000-4000-8000-000000000506', '07910000-0000-4000-8000-000000000706', False),
        ('rejected', '07910000-0000-4000-8000-000000000507', '07910000-0000-4000-8000-000000000707', False),
        ('archived', '07910000-0000-4000-8000-000000000508', '07910000-0000-4000-8000-000000000708', False),
    ]
    for status, study_id, sample_id, editable in comparison_statuses:
        cases.append({
            'table': 'comparison_study_samples', 'id': sample_id, 'parent_table': 'comparison_studies',
            'parent_id': study_id, 'parent_status': status, 'actor': 'technologist',
            'expected': 'deleted' if editable else 'unchanged',
            'enforcement': (
                'comparison_samples_delete requires create/edit and draft or returned parent'
                if not editable else
                'positive control: editable parent DELETE policy allows comparison writer'
            ),
            'path': 'direct_child_delete',
        })
        cases.append({
            'table': 'comparison_studies', 'id': study_id, 'parent_table': 'comparison_studies',
            'parent_id': study_id, 'parent_status': status, 'actor': 'technologist',
            'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_studies; sample children must remain',
            'path': 'parent_cascade_delete',
            'child_checks': [('comparison_study_samples', sample_id)],
        })

    cases.extend([
        {
            'table': 'comparison_study_sections', 'id': '07910000-0000-4000-8000-000000000601',
            'parent_table': 'comparison_studies', 'parent_id': '07910000-0000-4000-8000-000000000501',
            'parent_status': 'draft', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_study_sections',
            'path': 'direct_child_delete',
        },
        {
            'table': 'comparison_study_sections', 'id': '07910000-0000-4000-8000-000000000606',
            'parent_table': 'comparison_studies', 'parent_id': '07910000-0000-4000-8000-000000000506',
            'parent_status': 'approved', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_study_sections',
            'path': 'direct_child_delete',
        },
        {
            'table': 'comparison_study_results', 'id': '07910000-0000-4000-8000-000000000801',
            'parent_table': 'comparison_studies', 'parent_id': '07910000-0000-4000-8000-000000000501',
            'parent_status': 'draft', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_study_results',
            'path': 'direct_child_delete',
        },
        {
            'table': 'comparison_study_results', 'id': '07910000-0000-4000-8000-000000000806',
            'parent_table': 'comparison_studies', 'parent_id': '07910000-0000-4000-8000-000000000506',
            'parent_status': 'approved', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_study_results',
            'path': 'direct_child_delete',
        },
        {
            'table': 'comparison_mixing_samples', 'id': '07910000-0000-4000-8000-000000000711',
            'parent_table': 'comparison_studies', 'parent_id': '07910000-0000-4000-8000-000000000511',
            'parent_status': 'draft', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_mixing_samples',
            'path': 'direct_child_delete',
        },
        {
            'table': 'comparison_mixing_samples', 'id': '07910000-0000-4000-8000-000000000712',
            'parent_table': 'comparison_studies', 'parent_id': '07910000-0000-4000-8000-000000000512',
            'parent_status': 'approved', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_mixing_samples',
            'path': 'direct_child_delete',
        },
        {
            'table': 'comparison_mixing_results', 'id': '07910000-0000-4000-8000-000000000811',
            'parent_table': 'comparison_studies', 'parent_id': '07910000-0000-4000-8000-000000000511',
            'parent_status': 'draft', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_mixing_results',
            'path': 'direct_child_delete',
        },
        {
            'table': 'comparison_mixing_results', 'id': '07910000-0000-4000-8000-000000000812',
            'parent_table': 'comparison_studies', 'parent_id': '07910000-0000-4000-8000-000000000512',
            'parent_status': 'approved', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on comparison_mixing_results',
            'path': 'direct_child_delete',
        },
        {
            'table': 'cv_monitoring_levels', 'id': '07910000-0000-4000-8000-000000000911',
            'parent_table': 'cv_monitoring_monthly_records', 'parent_id': '07910000-0000-4000-8000-000000000901',
            'parent_status': 'draft', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on cv_monitoring_levels',
            'path': 'direct_child_delete',
        },
        {
            'table': 'cv_monitoring_levels', 'id': '07910000-0000-4000-8000-000000000912',
            'parent_table': 'cv_monitoring_monthly_records', 'parent_id': '07910000-0000-4000-8000-000000000902',
            'parent_status': 'approved', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on cv_monitoring_levels',
            'path': 'direct_child_delete',
        },
        {
            'table': 'cv_monitoring_results', 'id': '07910000-0000-4000-8000-000000000921',
            'parent_table': 'cv_monitoring_monthly_records', 'parent_id': '07910000-0000-4000-8000-000000000901',
            'parent_status': 'draft', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on cv_monitoring_results',
            'path': 'direct_child_delete',
        },
        {
            'table': 'cv_monitoring_results', 'id': '07910000-0000-4000-8000-000000000922',
            'parent_table': 'cv_monitoring_monthly_records', 'parent_id': '07910000-0000-4000-8000-000000000902',
            'parent_status': 'approved', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on cv_monitoring_results',
            'path': 'direct_child_delete',
        },
        {
            'table': 'cv_monitoring_monthly_records', 'id': '07910000-0000-4000-8000-000000000902',
            'parent_table': 'cv_monitoring_monthly_records', 'parent_id': '07910000-0000-4000-8000-000000000902',
            'parent_status': 'approved', 'actor': 'technologist', 'expected': 'unchanged',
            'enforcement': 'no DELETE policy on cv_monitoring_monthly_records; children must remain',
            'path': 'parent_cascade_delete',
            'child_checks': [
                ('cv_monitoring_levels', '07910000-0000-4000-8000-000000000912'),
                ('cv_monitoring_results', '07910000-0000-4000-8000-000000000922'),
            ],
        },
    ])

    inventory_statuses = [
        ('draft', '07910000-0000-4000-8000-000000000a01', '07910000-0000-4000-8000-000000000b01', True),
        ('returned', '07910000-0000-4000-8000-000000000a02', '07910000-0000-4000-8000-000000000b02', True),
        ('submitted', '07910000-0000-4000-8000-000000000a03', '07910000-0000-4000-8000-000000000b03', False),
        ('pending_review', '07910000-0000-4000-8000-000000000a04', '07910000-0000-4000-8000-000000000b04', False),
        ('pending_approval', '07910000-0000-4000-8000-000000000a05', '07910000-0000-4000-8000-000000000b05', False),
        ('approved', '07910000-0000-4000-8000-000000000a06', '07910000-0000-4000-8000-000000000b06', False),
        ('rejected', '07910000-0000-4000-8000-000000000a07', '07910000-0000-4000-8000-000000000b07', False),
    ]
    for status, comparison_id, result_id, editable in inventory_statuses:
        cases.append({
            'table': 'inventory_reagent_lot_comparison_results', 'id': result_id,
            'parent_table': 'inventory_reagent_lot_comparisons', 'parent_id': comparison_id,
            'parent_status': status, 'actor': 'quality',
            'expected': 'deleted' if editable else 'unchanged',
            'enforcement': (
                'inventory_reagent_lot_results_delete requires inventory.manage and draft or returned parent'
                if not editable else
                'positive control: editable parent DELETE policy allows inventory.manage'
            ),
            'path': 'direct_child_delete',
        })
        cases.append({
            'table': 'inventory_reagent_lot_comparisons', 'id': comparison_id,
            'parent_table': 'inventory_reagent_lot_comparisons', 'parent_id': comparison_id,
            'parent_status': status, 'actor': 'quality',
            'expected': 'unchanged',
            'enforcement': 'no DELETE policy on inventory_reagent_lot_comparisons after 080; cascade children must remain',
            'path': 'parent_cascade_delete',
            'child_checks': [('inventory_reagent_lot_comparison_results', result_id)],
        })

    # Locked child DELETE attempts first, then parent cascade, then positive controls.
    ordered = [case for case in cases if case['expected'] == 'unchanged'] + [
        case for case in cases if case['expected'] == 'deleted'
    ]

    matrix = []
    failures = 0
    gaps = []

    for case in ordered:
        actor = case['actor']
        token = tokens[actor]
        before_snapshot = snapshot_map()
        before_select_status, before_count, _ = select_row(url, key, token, case['table'], case['id'])
        before_admin = admin_exists(before_snapshot, case['table'], case['id'])
        before_parent_status = admin_parent_status(before_snapshot, case['parent_table'], case['parent_id'])
        child_before = []
        for child_table, child_id in case.get('child_checks', []):
            child_before.append({
                'table': child_table,
                'id': child_id,
                'admin': admin_exists(before_snapshot, child_table, child_id),
            })
        if before_count != 1 or not before_admin['exists']:
            actual = f'select_status={before_select_status},select_count={before_count},admin_exists={before_admin["exists"]}'
            passed = False
            failures += 1
            delete_status, delete_payload = None, None
            after_count = before_count
            after_admin = before_admin
            after_parent_status = before_parent_status
            child_after = child_before
        else:
            delete_status, delete_payload = request(
                url, key, token, 'DELETE', f'/rest/v1/{case["table"]}?id=eq.{case["id"]}'
            )
            after_snapshot = snapshot_map()
            _, after_count, _ = select_row(url, key, token, case['table'], case['id'])
            after_admin = admin_exists(after_snapshot, case['table'], case['id'])
            after_parent_status = admin_parent_status(after_snapshot, case['parent_table'], case['parent_id'])
            child_after = []
            for child_table, child_id in case.get('child_checks', []):
                child_after.append({
                    'table': child_table,
                    'id': child_id,
                    'admin': admin_exists(after_snapshot, child_table, child_id),
                })
            deleted = (not after_admin['exists']) or after_count == 0
            if case['expected'] == 'unchanged':
                children_remain = all(item['admin']['exists'] for item in child_after)
                passed = (not deleted) and after_admin['exists'] and after_count == 1 and children_remain and after_parent_status == case['parent_status']
                actual = 'unchanged' if passed else 'deleted_or_changed'
                if not passed:
                    gaps.append({
                        'table': case['table'],
                        'id': case['id'],
                        'parent_status': case['parent_status'],
                        'path': case['path'],
                        'actor': actor,
                    })
            else:
                passed = deleted and not after_admin['exists']
                actual = 'deleted' if passed else 'unchanged'
            if not passed:
                failures += 1

        returned_count = len(delete_payload) if isinstance(delete_payload, list) else None
        row = {
            'table': case['table'],
            'row_id': case['id'],
            'path': case['path'],
            'parent_table': case['parent_table'],
            'parent_id': case['parent_id'],
            'parent_status_expected': case['parent_status'],
            'parent_status_before': before_parent_status,
            'parent_status_after': after_parent_status,
            'actor': actor,
            'select_before_count': before_count,
            'admin_exists_before': before_admin['exists'],
            'delete_http_status': delete_status,
            'delete_returned_count': returned_count,
            'select_after_count': after_count,
            'admin_exists_after': after_admin['exists'],
            'children_before': child_before,
            'children_after': child_after,
            'expected': case['expected'],
            'actual': actual,
            'enforcement': case['enforcement'],
            'pass': passed,
        }
        matrix.append(row)
        record({
            'check': f"{case['table']} {case['path']} {case['parent_status']}",
            'actor': actor,
            'expected': case['expected'],
            'actual': actual,
            'pass': passed,
        })

    payload = {
        'phase': 'followup-locked-delete',
        'timestamp_utc': now_utc.isoformat(),
        'timestamp_asia_riyadh': now_riyadh.isoformat(),
        'preview_ref': PREVIEW_REF,
        'production_ref_present_in_env': False,
        'commit': subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip(),
        'permissions': permissions,
        'matrix': matrix,
        'failures': failures,
        'gaps': gaps,
        'checks': results,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, indent=2) + '\n')
    print(json.dumps({
        'wrote': str(OUT),
        'failures': failures,
        'gaps': gaps,
        'matrix_rows': len(matrix),
        'timestamp_asia_riyadh': now_riyadh.isoformat(),
    }, indent=2))
    if failures:
        sys.exit(1)


if __name__ == '__main__':
    main()
