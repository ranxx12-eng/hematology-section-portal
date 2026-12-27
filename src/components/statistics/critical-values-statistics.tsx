'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { fetchCriticalValueStatistics, type CriticalValueStatistics } from '@/lib/clinical/module-statistics';
import { StatisticsBucketList, StatisticsSummaryCard, StatisticsTrend } from '@/components/statistics/module-statistics-panel';

export function CriticalValuesStatistics() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [department, setDepartment] = useState('all');
  const [reviewStatus, setReviewStatus] = useState('all');
  const [data, setData] = useState<CriticalValueStatistics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchCriticalValueStatistics({
      dateFrom,
      dateTo,
      department: department === 'all' ? '' : department,
      reviewStatus: reviewStatus === 'all' ? '' : reviewStatus,
    });
    setData(result.data);
    setError(result.error);
    setLoading(false);
  }, [dateFrom, dateTo, department, reviewStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Critical Values Statistics</h1>
        <p className="text-muted-foreground">Aggregate counts only. Patient records are not available for this account. Groups smaller than 5 are suppressed.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <div>
          <Label htmlFor="cv-from">From</Label>
          <Input id="cv-from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="cv-to">To</Label>
          <Input id="cv-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <div>
          <Label>Department</Label>
          <Select value={department} onValueChange={setDepartment}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {(data?.filters.departments ?? []).map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Review status</Label>
          <Select value={reviewStatus} onValueChange={setReviewStatus}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(data?.filters.reviewStatuses ?? []).map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {data ? (
        <>
          <StatisticsSummaryCard title="Critical values" cell={data.total} />
          <div className="grid gap-4 lg:grid-cols-2">
            <StatisticsBucketList title="By review status" rows={data.byReviewStatus} total={data.total} />
            <StatisticsBucketList title="By department" rows={data.byDepartment} total={data.total} />
          </div>
          <StatisticsTrend rows={data.byMonth} />
        </>
      ) : null}
    </div>
  );
}
