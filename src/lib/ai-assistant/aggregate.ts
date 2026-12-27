export function countBy(
  rows: Array<Record<string, unknown>>,
  key: string,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const value = row[key];
    const label = value === null || value === undefined || value === '' ? 'unknown' : String(value);
    counts[label] = (counts[label] ?? 0) + 1;
  }
  return counts;
}

export function isOverdue(dateValue: unknown, today = new Date()): boolean {
  if (typeof dateValue !== 'string' || !dateValue) return false;
  const due = new Date(`${dateValue.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(due.getTime())) return false;
  const startOfToday = new Date(today);
  startOfToday.setHours(0, 0, 0, 0);
  return due < startOfToday;
}

export function daysFromNow(days: number, today = new Date()): string {
  const next = new Date(today);
  next.setDate(next.getDate() + days);
  return next.toISOString().slice(0, 10);
}

export function takeLabels(values: unknown[], limit = 8): string[] {
  return values
    .map((value) => (typeof value === 'string' ? value.trim() : ''))
    .filter(Boolean)
    .slice(0, limit);
}
