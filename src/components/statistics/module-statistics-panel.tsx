'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatStatisticsCell, statisticsPercent, type StatisticsBucket, type StatisticsCell } from '@/lib/statistics/aggregate';

export function StatisticsSummaryCard({ title, cell, total }: { title: string; cell: StatisticsCell; total?: StatisticsCell }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">{formatStatisticsCell(cell)}</p>
        {total ? <p className="text-xs text-muted-foreground">{statisticsPercent(cell, total)}</p> : null}
      </CardContent>
    </Card>
  );
}

export function StatisticsBucketList({ title, rows, total }: { title: string; rows: StatisticsBucket[]; total: StatisticsCell }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">No publishable aggregate rows for this filter. Groups smaller than 5 are omitted.</p> : null}
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between text-sm">
            <span>{row.key}</span>
            <span className="font-medium">
              {formatStatisticsCell(row.value)}
              {row.value.suppressed ? '' : ` · ${statisticsPercent(row.value, total)}`}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function StatisticsTrend({ rows }: { rows: StatisticsBucket[] }) {
  const visible = rows.filter((row) => !row.value.suppressed && row.value.count !== undefined);
  const max = Math.max(1, ...visible.map((row) => row.value.count ?? 0));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Monthly trend</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {rows.length === 0 ? <p className="text-sm text-muted-foreground">No monthly totals for this filter.</p> : null}
        {rows.map((row) => (
          <div key={row.key} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>{row.key}</span>
              <span>{formatStatisticsCell(row.value)}</span>
            </div>
            <div className="h-2 rounded bg-muted">
              <div
                className="h-2 rounded bg-primary"
                style={{ width: row.value.suppressed || row.value.count === undefined ? '0%' : `${(row.value.count / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
