import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getServiceScopeContent } from '@/lib/portal-content/service-scope';
import { COMMAND_CENTER_NAV_GROUPS } from '@/lib/dashboard/command-center-nav';

describe('service scope page', () => {
  it('provides English and Arabic scope covering purpose, modules, roles, reporting, and LIS boundaries', () => {
    for (const locale of ['en', 'ar'] as const) {
      const content = getServiceScopeContent(locale);
      expect(content.sections.map((section) => section.id)).toEqual([
        'purpose',
        'modules',
        'roles',
        'reporting',
        'boundaries',
      ]);
      expect(content.implemented.length).toBeGreaterThan(0);
      expect(content.planned.length).toBeGreaterThan(0);
    }
    expect(getServiceScopeContent('en').title).toBe('Service Scope');
    expect(getServiceScopeContent('ar').title).toBe('نطاق الخدمة');
    expect(getServiceScopeContent('en').sections.find((section) => section.id === 'boundaries')?.items.join(' ')).toContain('Laboratory Information System');
    expect(getServiceScopeContent('en').sections.find((section) => section.id === 'roles')?.items.join(' ')).toContain('Restricted Viewer');
  });

  it('adds Service Scope to About navigation without export actions', () => {
    const about = COMMAND_CENTER_NAV_GROUPS.find((group) => group.id === 'grp-about');
    expect(about?.items.some((item) => item.href === '/service-scope')).toBe(true);
    const page = readFileSync(resolve('src/app/[locale]/(dashboard)/service-scope/page.tsx'), 'utf8');
    expect(page).not.toMatch(/Export|Print|Download|PortalExportGate/);
  });
});
