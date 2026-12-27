import { describe, expect, it } from 'vitest';
import {
  formatStatisticsCell,
  isStatisticsCell,
  statisticsPayloadContainsIdentifier,
  statisticsPercent,
} from '@/lib/statistics/aggregate';
import { canUsePortalExport, setPortalExportDenied, isPortalExportDenied } from '@/lib/permissions/portal-export';
import { hasPermission, ROLE_PERMISSIONS } from '@/lib/permissions/roles';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('restricted viewer statistics', () => {
  it('suppresses cells below the minimum size', () => {
    expect(isStatisticsCell({ suppressed: true })).toBe(true);
    expect(isStatisticsCell({ suppressed: false, count: 4 })).toBe(false);
    expect(isStatisticsCell({ suppressed: false, count: 5 })).toBe(true);
    expect(formatStatisticsCell({ suppressed: true })).toBe('Suppressed');
    expect(statisticsPercent({ suppressed: false, count: 5 }, { suppressed: false, count: 10 })).toBe('50%');
  });

  it('detects patient identifier fields in a payload', () => {
    expect(statisticsPayloadContainsIdentifier({ total: { suppressed: false, count: 8 } })).toBe(false);
    expect(statisticsPayloadContainsIdentifier({ patientName: 'Synthetic' })).toBe(true);
    expect(statisticsPayloadContainsIdentifier({ note: 'MRN 123' })).toBe(true);
  });

  it('keeps read_only unchanged and gives restricted_viewer statistics without record view', () => {
    expect(hasPermission('read_only', 'critical_values.view')).toBe(false);
    expect(hasPermission('read_only', 'sample_rejections.view')).toBe(false);
    expect(hasPermission('read_only', 'critical_values.statistics')).toBe(false);
    expect(hasPermission('restricted_viewer', 'critical_values.statistics')).toBe(true);
    expect(hasPermission('restricted_viewer', 'sample_rejections.statistics')).toBe(true);
    expect(hasPermission('restricted_viewer', 'critical_values.view')).toBe(false);
    expect(hasPermission('restricted_viewer', 'sample_rejections.view')).toBe(false);
    expect(hasPermission('restricted_viewer', 'portal.restricted_viewer')).toBe(true);
    expect(hasPermission('restricted_viewer', 'equipment.view')).toBe(false);
    expect(hasPermission('restricted_viewer', 'ppm_calibration.view')).toBe(false);
    expect(hasPermission('lab_technologist', 'critical_values.view')).toBe(true);
    expect(ROLE_PERMISSIONS.read_only.includes('portal.restricted_viewer')).toBe(false);
  });

  it('denies portal export for restricted viewers only', () => {
    expect(canUsePortalExport((permission) => permission === 'portal.restricted_viewer')).toBe(false);
    expect(canUsePortalExport(() => false)).toBe(true);
    setPortalExportDenied(true);
    expect(isPortalExportDenied()).toBe(true);
    setPortalExportDenied(false);
  });

  it('documents aggregation safeguards in the statistics migration', () => {
    const sql = readFileSync(resolve('supabase/migrations/082_restricted_viewer_statistics.sql'), 'utf8');
    expect(sql).toContain("has_permission('critical_values.statistics')");
    expect(sql).toContain("has_permission('sample_rejections.statistics')");
    expect(sql).toContain('p_count < 5');
    expect(sql).toContain('HAVING count(*) >= 5');
    expect(sql).toContain('statistics_breakdown_publishable');
    expect(sql).toContain("NOT public.has_permission('portal.restricted_viewer')");
    expect(sql).not.toMatch(/patient_name|patient_id|patient_acc_number|patient_lab_accession/);
    expect(sql).toContain("WHERE rv.name = 'restricted_viewer'");
    expect(sql).not.toMatch(/UPDATE public\.role_permissions[\s\S]*read_only/);
  });
});
