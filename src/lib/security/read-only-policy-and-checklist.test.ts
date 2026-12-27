import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migration = readFileSync(
  resolve(process.cwd(), 'supabase/migrations/079_read_only_child_policies_and_checklist_view.sql'),
  'utf8',
);
const parentDeleteMigration = readFileSync(
  resolve(process.cwd(), 'supabase/migrations/080_inventory_lot_parent_delete_lock.sql'),
  'utf8',
);
const loader = readFileSync(resolve(process.cwd(), 'src/lib/clinical/alinity-qc-checklist.ts'), 'utf8');
const ui = readFileSync(resolve(process.cwd(), 'src/components/qc-records/alinity-qc-checklist.tsx'), 'utf8');

const replacedPolicies = [
  'stain_qc_daily_results_all',
  'stain_qc_responsibility_all',
  'stain_qc_corrective_all',
  'comparison_sections_all',
  'comparison_samples_all',
  'comparison_results_all',
  'comparison_mixing_samples_all',
  'comparison_mixing_results_all',
  'cv_levels_all',
  'cv_results_all',
  'inventory_reagent_lot_results_all',
];

describe('read-only child policies and checklist viewing', () => {
  it('drops each confirmed FOR ALL view policy and replaces it with command-specific policies', () => {
    for (const policy of replacedPolicies) {
      expect(migration).toContain(`DROP POLICY IF EXISTS ${policy}`);
    }
    expect(migration).toContain('FOR SELECT TO authenticated');
    expect(migration).toContain('FOR INSERT TO authenticated');
    expect(migration).toContain('FOR UPDATE TO authenticated');
    expect(migration).toContain('FOR DELETE TO authenticated');
    expect(migration).not.toMatch(/FOR ALL TO authenticated/);
  });

  it('requires qc.manage before ensure_alinity_qc_checklist can create a month', () => {
    expect(migration).toContain("IF NOT public.has_permission('qc.manage') THEN");
    expect(migration).toContain('Not authorized to create this checklist');
    expect(migration).not.toContain("IF NOT public.has_permission('qc.view') THEN");
  });

  it('loads an existing checklist without calling the create RPC', () => {
    const loadFn = loader.slice(loader.indexOf('export async function loadAlinityChecklist'), loader.indexOf('export async function createAlinityChecklist'));
    expect(loadFn).toContain(".from('alinity_qc_checklists')");
    expect(loadFn).not.toContain('ensure_alinity_qc_checklist');
    expect(loader).toContain('export async function createAlinityChecklist');
    expect(loader).toContain("rpc('ensure_alinity_qc_checklist'");
  });

  it('replaces the inventory parent FOR ALL policy so locked studies cannot be hard-deleted', () => {
    expect(parentDeleteMigration).toContain('DROP POLICY IF EXISTS inventory_reagent_lot_manage');
    expect(parentDeleteMigration).toContain('CREATE POLICY inventory_reagent_lot_insert');
    expect(parentDeleteMigration).toContain('CREATE POLICY inventory_reagent_lot_update');
    expect(parentDeleteMigration).not.toContain('FOR DELETE TO authenticated');
    expect(parentDeleteMigration).not.toMatch(/FOR ALL TO authenticated/);
  });

  it('shows an explicit create action and does not create from view controls', () => {
    expect(ui).toContain('Create Monthly Checklist');
    expect(ui).toContain('createAlinityChecklist');
    expect(ui).toContain('Opening this page does not create one.');
    expect(ui).toContain("can('qc.manage')");
  });
});
