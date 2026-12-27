import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Profile } from '@/types';
import { AI_ASSISTANT_QUERY_ROW_LIMIT } from '@/lib/ai-assistant/limits';
import { countBy, daysFromNow, isOverdue, takeLabels } from '@/lib/ai-assistant/aggregate';
import { resolveAssistantAccess, type AssistantAccess } from '@/lib/ai-assistant/modules';
import { contextContainsForbiddenIdentifier } from '@/lib/ai-assistant/redact';

export interface AssistantPortalContext {
  generatedAt: string;
  role: string;
  access: AssistantAccess;
  modules: Record<string, unknown>;
}

type Row = Record<string, unknown>;

async function selectRows(
  supabase: SupabaseClient,
  table: string,
  columns: string,
): Promise<Row[]> {
  const { data, error } = await supabase
    .from(table)
    .select(columns)
    .is('deleted_at', null)
    .limit(AI_ASSISTANT_QUERY_ROW_LIMIT);

  if (error || !data) return [];
  return data as unknown as Row[];
}

async function loadTasks(supabase: SupabaseClient) {
  const rows = await selectRows(supabase, 'tasks', 'title, status, priority, due_date, task_type');
  const open = rows.filter((row) => row.status !== 'completed');
  const overdue = open.filter((row) => isOverdue(row.due_date));
  return {
    totalVisible: rows.length,
    byStatus: countBy(rows, 'status'),
    byPriority: countBy(rows, 'priority'),
    openCount: open.length,
    overdueCount: overdue.length,
    overdueTitles: takeLabels(overdue.map((row) => row.title)),
  };
}

async function loadInstruments(supabase: SupabaseClient) {
  const rows = await selectRows(
    supabase,
    'instruments',
    'name, status, next_maintenance, calibration_due_date',
  );
  const maintenanceDue = rows.filter((row) => isOverdue(row.next_maintenance));
  const calibrationDue = rows.filter((row) => isOverdue(row.calibration_due_date));
  return {
    totalVisible: rows.length,
    byStatus: countBy(rows, 'status'),
    maintenanceDueCount: maintenanceDue.length,
    calibrationDueCount: calibrationDue.length,
    maintenanceDueNames: takeLabels(maintenanceDue.map((row) => row.name)),
    calibrationDueNames: takeLabels(calibrationDue.map((row) => row.name)),
  };
}

async function loadMaintenance(supabase: SupabaseClient) {
  const rows = await selectRows(supabase, 'maintenance_records', 'maintenance_type, result, maintenance_date');
  return {
    totalVisible: rows.length,
    byResult: countBy(rows, 'result'),
    byType: countBy(rows, 'maintenance_type'),
  };
}

async function loadQc(supabase: SupabaseClient) {
  const rows = await selectRows(
    supabase,
    'qc_records',
    'test_name, qc_status, review_status, resolution_status, recorded_at',
  );
  const outOfControl = rows.filter((row) => row.qc_status === 'OUT' || row.qc_status === 'out');
  return {
    totalVisible: rows.length,
    byQcStatus: countBy(rows, 'qc_status'),
    byReviewStatus: countBy(rows, 'review_status'),
    byResolutionStatus: countBy(rows, 'resolution_status'),
    outOfControlCount: outOfControl.length,
    outOfControlTests: takeLabels(outOfControl.map((row) => row.test_name)),
  };
}

async function loadCriticalValueRows(supabase: SupabaseClient) {
  const rows = await selectRows(
    supabase,
    'critical_values',
    'record_date, test_name, department, review_status',
  );
  return {
    mode: 'aggregated_rows',
    totalVisible: rows.length,
    byReviewStatus: countBy(rows, 'review_status'),
    byDepartment: countBy(rows, 'department'),
    byTest: countBy(rows, 'test_name'),
  };
}

async function loadSampleRejectionRows(supabase: SupabaseClient) {
  const rows = await selectRows(
    supabase,
    'sample_rejections',
    'department_name, rejection_reasons, supervisor_review_status, replacement_sample_status, discard_status',
  );
  const reasonCounts: Record<string, number> = {};
  for (const row of rows) {
    const reasons = Array.isArray(row.rejection_reasons) ? row.rejection_reasons : [];
    for (const reason of reasons) {
      const label = String(reason);
      reasonCounts[label] = (reasonCounts[label] ?? 0) + 1;
    }
  }
  return {
    mode: 'aggregated_rows',
    totalVisible: rows.length,
    byReviewStatus: countBy(rows, 'supervisor_review_status'),
    byReplacementStatus: countBy(rows, 'replacement_sample_status'),
    byDiscardStatus: countBy(rows, 'discard_status'),
    byDepartment: countBy(rows, 'department_name'),
    byReason: reasonCounts,
  };
}

async function loadCriticalValueStatistics(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc('critical_values_statistics', {
    p_date_from: null,
    p_date_to: null,
    p_department: null,
    p_review_status: null,
  });
  if (error) return { mode: 'statistics', available: false };
  return { mode: 'statistics', available: true, statistics: data };
}

async function loadSampleRejectionStatistics(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc('sample_rejections_statistics', {
    p_date_from: null,
    p_date_to: null,
    p_department: null,
    p_reason: null,
    p_test: null,
    p_tube: null,
    p_replacement_status: null,
    p_review_status: null,
    p_discard_status: null,
  });
  if (error) return { mode: 'statistics', available: false };
  return { mode: 'statistics', available: true, statistics: data };
}

async function loadTat(supabase: SupabaseClient) {
  const rows = await selectRows(
    supabase,
    'tat_records',
    'test_type, priority, department, status, calculated_tat_minutes, target_tat_minutes',
  );
  const pending = await selectRows(
    supabase,
    'pending_samples',
    'test_name, priority, current_status, is_active',
  );
  const activePending = pending.filter((row) => row.is_active !== false);
  const tatValues = rows
    .map((row) => Number(row.calculated_tat_minutes))
    .filter((value) => Number.isFinite(value));
  const averageTat = tatValues.length
    ? Math.round(tatValues.reduce((sum, value) => sum + value, 0) / tatValues.length)
    : null;

  return {
    totalVisible: rows.length,
    byStatus: countBy(rows, 'status'),
    byPriority: countBy(rows, 'priority'),
    averageTatMinutes: averageTat,
    pendingActiveCount: activePending.length,
    pendingByStatus: countBy(activePending, 'current_status'),
  };
}

async function loadTraining(supabase: SupabaseClient) {
  const courses = await selectRows(supabase, 'training_courses', 'title, category, status, due_date');
  const enrollments = await supabase
    .from('training_enrollments')
    .select('status')
    .is('deleted_at', null)
    .limit(AI_ASSISTANT_QUERY_ROW_LIMIT);
  const enrollmentRows = (enrollments.data ?? []) as unknown as Row[];
  return {
    courseCount: courses.length,
    coursesByStatus: countBy(courses, 'status'),
    overdueCourseCount: courses.filter((row) => isOverdue(row.due_date) && row.status !== 'completed').length,
    enrollmentCount: enrollmentRows.length,
    enrollmentsByStatus: countBy(enrollmentRows, 'status'),
  };
}

async function loadInventory(supabase: SupabaseClient) {
  const rows = await selectRows(
    supabase,
    'inventory_items',
    'item_name, category, quantity, minimum_stock, expiry_date, status',
  );
  const soon = daysFromNow(30);
  const lowStock = rows.filter((row) => Number(row.quantity) <= Number(row.minimum_stock));
  const expiring = rows.filter((row) => typeof row.expiry_date === 'string' && row.expiry_date <= soon);
  return {
    totalVisible: rows.length,
    byStatus: countBy(rows, 'status'),
    byCategory: countBy(rows, 'category'),
    lowStockCount: lowStock.length,
    expiringWithin30DaysCount: expiring.length,
    lowStockItems: takeLabels(lowStock.map((row) => row.item_name)),
    expiringItems: takeLabels(expiring.map((row) => row.item_name)),
  };
}

async function loadRisk(supabase: SupabaseClient) {
  const rows = await selectRows(supabase, 'risks', 'title, category, status, risk_score, due_date');
  const open = rows.filter((row) => row.status !== 'closed');
  return {
    totalVisible: rows.length,
    byStatus: countBy(rows, 'status'),
    byCategory: countBy(rows, 'category'),
    openCount: open.length,
    overdueOpenCount: open.filter((row) => isOverdue(row.due_date)).length,
    highScoreOpenCount: open.filter((row) => Number(row.risk_score) >= 15).length,
  };
}

async function loadCapa(supabase: SupabaseClient) {
  const rows = await selectRows(supabase, 'capa_records', 'source, status, due_date');
  const open = rows.filter((row) => row.status !== 'closed');
  return {
    totalVisible: rows.length,
    byStatus: countBy(rows, 'status'),
    bySource: countBy(rows, 'source'),
    openCount: open.length,
    overdueOpenCount: open.filter((row) => isOverdue(row.due_date)).length,
  };
}

async function loadEmployees(supabase: SupabaseClient) {
  const rows = await selectRows(supabase, 'employees', 'employment_status, section, is_active');
  return {
    visibleCount: rows.length,
    byEmploymentStatus: countBy(rows, 'employment_status'),
    bySection: countBy(rows, 'section'),
    activeCount: rows.filter((row) => row.is_active !== false).length,
  };
}

export async function buildAssistantPortalContext(
  supabase: SupabaseClient,
  profile: Profile,
): Promise<AssistantPortalContext> {
  const access = resolveAssistantAccess(profile.permissions, profile.role);
  const modules: Record<string, unknown> = {};

  if (access.modules.includes('tasks')) modules.tasks = await loadTasks(supabase);
  if (access.modules.includes('instruments')) modules.instruments = await loadInstruments(supabase);
  if (access.modules.includes('maintenance')) modules.maintenance = await loadMaintenance(supabase);
  if (access.modules.includes('qc')) modules.qc = await loadQc(supabase);

  if (access.criticalValuesMode === 'rows') {
    modules.critical_values = await loadCriticalValueRows(supabase);
  } else if (access.criticalValuesMode === 'statistics') {
    modules.critical_values = await loadCriticalValueStatistics(supabase);
  }

  if (access.sampleRejectionsMode === 'rows') {
    modules.sample_rejections = await loadSampleRejectionRows(supabase);
  } else if (access.sampleRejectionsMode === 'statistics') {
    modules.sample_rejections = await loadSampleRejectionStatistics(supabase);
  }

  if (access.modules.includes('tat')) modules.tat = await loadTat(supabase);
  if (access.modules.includes('training')) modules.training = await loadTraining(supabase);
  if (access.modules.includes('inventory')) modules.inventory = await loadInventory(supabase);
  if (access.modules.includes('risk')) modules.risk = await loadRisk(supabase);
  if (access.modules.includes('capa')) modules.capa = await loadCapa(supabase);
  if (access.modules.includes('employees')) modules.employees = await loadEmployees(supabase);

  const context: AssistantPortalContext = {
    generatedAt: new Date().toISOString(),
    role: profile.role,
    access,
    modules,
  };

  if (contextContainsForbiddenIdentifier(context)) {
    return {
      ...context,
      modules: {},
    };
  }

  return context;
}
