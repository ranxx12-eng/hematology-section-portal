import type { Permission, Role } from '@/lib/permissions/roles';
import { hasEffectivePermission } from '@/lib/auth/effective-permissions';

export const ASSISTANT_MODULES = [
  'tasks',
  'instruments',
  'maintenance',
  'qc',
  'critical_values',
  'sample_rejections',
  'tat',
  'training',
  'inventory',
  'risk',
  'capa',
  'employees',
] as const;

export type AssistantModule = (typeof ASSISTANT_MODULES)[number];

export interface AssistantAccess {
  modules: AssistantModule[];
  criticalValuesMode: 'none' | 'rows' | 'statistics';
  sampleRejectionsMode: 'none' | 'rows' | 'statistics';
}

export function resolveAssistantAccess(
  permissions: Permission[] | undefined,
  role: Role,
): AssistantAccess {
  const can = (permission: Permission) => hasEffectivePermission(permissions, role, permission);
  const modules: AssistantModule[] = [];

  if (can('tasks.view')) modules.push('tasks');
  if (can('instruments.view')) modules.push('instruments');
  if (can('maintenance.view')) modules.push('maintenance');
  if (can('qc.view')) modules.push('qc');

  let criticalValuesMode: AssistantAccess['criticalValuesMode'] = 'none';
  if (can('critical_values.view')) {
    criticalValuesMode = 'rows';
    modules.push('critical_values');
  } else if (can('critical_values.statistics')) {
    criticalValuesMode = 'statistics';
    modules.push('critical_values');
  }

  let sampleRejectionsMode: AssistantAccess['sampleRejectionsMode'] = 'none';
  if (can('sample_rejections.view')) {
    sampleRejectionsMode = 'rows';
    modules.push('sample_rejections');
  } else if (can('sample_rejections.statistics')) {
    sampleRejectionsMode = 'statistics';
    modules.push('sample_rejections');
  }

  if (can('tat.view')) modules.push('tat');
  if (can('training.view')) modules.push('training');
  if (can('inventory.view')) modules.push('inventory');
  if (can('risk.view')) modules.push('risk');
  if (can('capa.view')) modules.push('capa');
  if (can('employees.view')) modules.push('employees');

  return { modules, criticalValuesMode, sampleRejectionsMode };
}
