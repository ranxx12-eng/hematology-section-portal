'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { fetchSampleRejectionStatistics, type SampleRejectionStatistics } from '@/lib/clinical/module-statistics';
import { StatisticsBucketList, StatisticsSummaryCard, StatisticsTrend } from '@/components/statistics/module-statistics-panel';

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return (
    <div>
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All</SelectItem>
          {options.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

export function SampleRejectionsStatistics() {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [department, setDepartment] = useState('all');
  const [reason, setReason] = useState('all');
  const [test, setTest] = useState('all');
  const [tube, setTube] = useState('all');
  const [replacementStatus, setReplacementStatus] = useState('all');
  const [reviewStatus, setReviewStatus] = useState('all');
  const [discardStatus, setDiscardStatus] = useState('all');
  const [data, setData] = useState<SampleRejectionStatistics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await fetchSampleRejectionStatistics({
      dateFrom,
      dateTo,
      department: department === 'all' ? '' : department,
      reason: reason === 'all' ? '' : reason,
      test: test === 'all' ? '' : test,
      tube: tube === 'all' ? '' : tube,
      replacementStatus: replacementStatus === 'all' ? '' : replacementStatus,
      reviewStatus: reviewStatus === 'all' ? '' : reviewStatus,
      discardStatus: discardStatus === 'all' ? '' : discardStatus,
    });
    setData(result.data);
    setError(result.error);
    setLoading(false);
  }, [dateFrom, dateTo, department, reason, test, tube, replacementStatus, reviewStatus, discardStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sample Rejection Statistics</h1>
        <p className="text-muted-foreground">Aggregate counts only. Patient records are not available for this account. Groups smaller than 5 are suppressed.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <Label htmlFor="sr-from">From</Label>
          <Input id="sr-from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="sr-to">To</Label>
          <Input id="sr-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <FilterSelect label="Department" value={department} onChange={setDepartment} options={data?.filters.departments ?? []} />
        <FilterSelect label="Reason" value={reason} onChange={setReason} options={data?.filters.reasons ?? []} />
        <FilterSelect label="Test" value={test} onChange={setTest} options={data?.filters.tests ?? []} />
        <FilterSelect label="Tube" value={tube} onChange={setTube} options={data?.filters.tubes ?? []} />
        <FilterSelect label="Replacement" value={replacementStatus} onChange={setReplacementStatus} options={data?.filters.replacementStatuses ?? []} />
        <FilterSelect label="Review" value={reviewStatus} onChange={setReviewStatus} options={data?.filters.reviewStatuses ?? []} />
        <FilterSelect label="Discard" value={discardStatus} onChange={setDiscardStatus} options={data?.filters.discardStatuses ?? []} />
      </div>
      {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {data ? (
        <>
          <StatisticsSummaryCard title="Sample rejections" cell={data.total} />
          <div className="grid gap-4 lg:grid-cols-2">
            <StatisticsBucketList title="By reason" rows={data.byReason} total={data.total} />
            <StatisticsBucketList title="By department" rows={data.byDepartment} total={data.total} />
          </div>
          <StatisticsTrend rows={data.byMonth} />
        </>
      ) : null}
    </div>
  );
}
