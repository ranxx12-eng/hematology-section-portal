import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hasPermission } from '@/lib/permissions/roles';
import { fetchSampleRejections } from '@/lib/clinical/sample-rejections';

const QUERY_DELAY_MS = 25;
const ROW_COUNT = 120;

type QueryState = {
  table: string;
  op: 'select' | 'insert' | 'update';
};

const stats = {
  queries: 0,
  tables: [] as string[],
};

function delay(ms: number) {
  return new Promise((resolveDelay) => {
    setTimeout(resolveDelay, ms);
  });
}

function makeRows() {
  return Array.from({ length: ROW_COUNT }, (_, index) => ({
    id: `rej-${index + 1}`,
    patient_id: `SYNTH-${index + 1}`,
    patient_name: 'Synthetic Patient',
    patient_lab_accession: `ACC-${index + 1}`,
    department_name: 'Emergency Department',
    rejection_date: '2026-12-01',
    rejection_time: '08:00:00',
    rejected_tests: ['CBC'],
    rejected_tube: 'EDTA',
    rejection_reasons: ['Specimen Hemolyzed'],
    other_rejection_reason: null,
    informed_nurse_name: 'Nurse',
    nurse_id: 'N1',
    nurse_notification_date: '2026-12-01',
    nurse_notification_time: '08:05:00',
    doctor_notification_required: false,
    doctor_name: null,
    doctor_id: null,
    doctor_notification_date: null,
    doctor_notification_time: null,
    created_by: 'user-1',
    created_by_staff_name: 'Staff',
    created_by_staff_id: 'S1',
    record_created_date: '2026-12-01',
    record_created_time: '08:10:00',
    supervisor_review_status: 'pending_supervisor_review',
    supervisor_review_comment: null,
    reviewed_by_user_id: null,
    reviewed_by_name: null,
    reviewed_by_staff_id: null,
    reviewed_date: null,
    reviewed_time: null,
    replacement_sample_status: 'Awaiting Replacement Sample',
    replacement_received_date: null,
    replacement_received_time: null,
    replacement_received_by_user_id: null,
    replacement_received_by_name: null,
    replacement_received_by_staff_id: null,
    completion_date: null,
    completion_time: null,
    completed_by_user_id: null,
    completed_by_name: null,
    completed_by_staff_id: null,
    discard_due_at: '2026-12-20T08:00:00.000Z',
    discard_status: 'not_due',
    discard_date: null,
    discard_time: null,
    discarded_by_user_id: null,
    discarded_by_name: null,
    discarded_by_staff_id: null,
    discard_comment: null,
    comments: null,
    pending_sample_id: `pending-${index + 1}`,
    created_at: '2026-12-01T08:10:00.000Z',
    updated_at: '2026-12-01T08:10:00.000Z',
  }));
}

function createBuilder(table: string) {
  const state: QueryState = { table, op: 'select' };
  const builder = {
    select() {
      return builder;
    },
    insert() {
      state.op = 'insert';
      return builder;
    },
    update() {
      state.op = 'update';
      return builder;
    },
    eq() {
      return builder;
    },
    is() {
      return builder;
    },
    order() {
      return builder;
    },
    async maybeSingle() {
      stats.queries += 1;
      stats.tables.push(`${table}:${state.op}:maybeSingle`);
      await delay(QUERY_DELAY_MS);
      return { data: { id: 'pending-linked' }, error: null };
    },
    async single() {
      stats.queries += 1;
      stats.tables.push(`${table}:${state.op}:single`);
      await delay(QUERY_DELAY_MS);
      return { data: { id: 'pending-created' }, error: null };
    },
    then(resolveThen: (value: { data: unknown; error: null }) => unknown, reject?: (reason: unknown) => unknown) {
      return delay(QUERY_DELAY_MS)
        .then(() => {
          stats.queries += 1;
          stats.tables.push(`${table}:${state.op}`);
          if (table === 'sample_rejections' && state.op === 'select') {
            return { data: makeRows(), error: null };
          }
          return { data: [], error: null };
        })
        .then(resolveThen, reject);
    },
  };
  return builder;
}

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: (table: string) => createBuilder(table),
  }),
}));

describe('sample rejection list load cost', () => {
  beforeEach(() => {
    stats.queries = 0;
    stats.tables = [];
  });

  it('loads 120 rows with a single list query and no workflow writes', async () => {
    const started = Date.now();
    const result = await fetchSampleRejections();
    const elapsedMs = Date.now() - started;

    writeFileSync('/tmp/sample-rejections-load-timing-after.json', JSON.stringify({
      elapsedMs,
      queries: stats.queries,
      pendingSampleQueries: stats.tables.filter((entry) => entry.startsWith('pending_samples')).length,
      rejectionQueries: stats.tables.filter((entry) => entry.startsWith('sample_rejections')).length,
      rowCount: result.data.length,
      discardDueCount: result.data.filter((row) => row.discardStatus === 'discard_due').length,
      error: result.error,
    }, null, 2));

    expect(result.error).toBeNull();
    expect(result.data).toHaveLength(ROW_COUNT);
    expect(stats.queries).toBe(1);
    expect(stats.tables.filter((entry) => entry.startsWith('pending_samples'))).toHaveLength(0);
    expect(result.data.every((row) => row.discardStatus === 'discard_due')).toBe(true);
    expect(elapsedMs).toBeLessThan(1000);
  });
});

describe('sample rejection access protections', () => {
  it('keeps staff row access and restricted-viewer statistics-only access', () => {
    expect(hasPermission('system_admin', 'sample_rejections.view')).toBe(true);
    expect(hasPermission('lab_technologist', 'sample_rejections.view')).toBe(true);
    expect(hasPermission('senior_lab_technologist', 'sample_rejections.view')).toBe(true);
    expect(hasPermission('restricted_viewer', 'sample_rejections.view')).toBe(false);
    expect(hasPermission('restricted_viewer', 'sample_rejections.statistics')).toBe(true);
    expect(hasPermission('restricted_viewer', 'portal.restricted_viewer')).toBe(true);
  });

  it('keeps the Sample Rejections page on the statistics branch for restricted viewers', () => {
    const page = readFileSync(resolve('src/app/[locale]/(dashboard)/sample-rejections/page.tsx'), 'utf8');
    expect(page).toContain("can('sample_rejections.view')");
    expect(page).toContain("can('sample_rejections.statistics')");
    expect(page).toContain('SampleRejectionsStatistics');
    expect(page).toContain('Retry');
    expect(page).toContain('setLoading(false)');
  });

  it('does not weaken sample rejection SELECT RLS in this change', () => {
    const policy = readFileSync(resolve('supabase/migrations/082_restricted_viewer_statistics.sql'), 'utf8');
    expect(policy).toContain("public.has_permission('sample_rejections.view')");
    expect(policy).toContain("NOT public.has_permission('portal.restricted_viewer')");
  });
});
