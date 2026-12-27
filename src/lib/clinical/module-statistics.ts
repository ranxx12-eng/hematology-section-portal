import { createClient } from '@/lib/supabase/client';
import type { StatisticsBucket, StatisticsCell } from '@/lib/statistics/aggregate';

export interface CriticalValueStatistics {
  total: StatisticsCell;
  byReviewStatus: StatisticsBucket[];
  byDepartment: StatisticsBucket[];
  byMonth: StatisticsBucket[];
  filters: { departments: string[]; reviewStatuses: string[] };
}

export interface SampleRejectionStatistics {
  total: StatisticsCell;
  byReason: StatisticsBucket[];
  byDepartment: StatisticsBucket[];
  byMonth: StatisticsBucket[];
  filters: {
    departments: string[];
    reasons: string[];
    tests: string[];
    tubes: string[];
    replacementStatuses: string[];
    reviewStatuses: string[];
    discardStatuses: string[];
  };
}

export async function fetchCriticalValueStatistics(filters: {
  dateFrom?: string;
  dateTo?: string;
  department?: string;
  reviewStatus?: string;
}): Promise<{ data: CriticalValueStatistics | null; error: string | null }> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('critical_values_statistics', {
    p_date_from: filters.dateFrom || null,
    p_date_to: filters.dateTo || null,
    p_department: filters.department || null,
    p_review_status: filters.reviewStatus || null,
  });
  if (error) return { data: null, error: error.message };
  return { data: data as CriticalValueStatistics, error: null };
}

export async function fetchSampleRejectionStatistics(filters: {
  dateFrom?: string;
  dateTo?: string;
  department?: string;
  reason?: string;
  test?: string;
  tube?: string;
  replacementStatus?: string;
  reviewStatus?: string;
  discardStatus?: string;
}): Promise<{ data: SampleRejectionStatistics | null; error: string | null }> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('sample_rejections_statistics', {
    p_date_from: filters.dateFrom || null,
    p_date_to: filters.dateTo || null,
    p_department: filters.department || null,
    p_reason: filters.reason || null,
    p_test: filters.test || null,
    p_tube: filters.tube || null,
    p_replacement_status: filters.replacementStatus || null,
    p_review_status: filters.reviewStatus || null,
    p_discard_status: filters.discardStatus || null,
  });
  if (error) return { data: null, error: error.message };
  return { data: data as SampleRejectionStatistics, error: null };
}
