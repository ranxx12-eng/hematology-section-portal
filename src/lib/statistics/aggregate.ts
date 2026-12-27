export const STATISTICS_MINIMUM_CELL_SIZE = 5;

export interface StatisticsCell {
  suppressed: boolean;
  count?: number;
}

export interface StatisticsBucket {
  key: string;
  value: StatisticsCell;
}

export function isStatisticsCell(value: unknown): value is StatisticsCell {
  if (!value || typeof value !== 'object') return false;
  const cell = value as StatisticsCell;
  if (cell.suppressed === true) return cell.count === undefined;
  return cell.suppressed === false && typeof cell.count === 'number' && cell.count >= STATISTICS_MINIMUM_CELL_SIZE;
}

export function formatStatisticsCell(cell: StatisticsCell | undefined): string {
  if (!cell || cell.suppressed || cell.count === undefined) return 'Suppressed';
  return String(cell.count);
}

export function statisticsPercent(part: StatisticsCell | undefined, total: StatisticsCell | undefined): string {
  if (!part || !total || part.suppressed || total.suppressed || !part.count || !total.count) return 'Suppressed';
  return `${Math.round((part.count / total.count) * 1000) / 10}%`;
}

const IDENTIFIER_KEY_PATTERN = /^(patient|mrn|accession|comment|sampleNumber|sample_number|medicalRecord|medical_record|patientName|patient_name|patientId|patient_id|patientAccNumber|patient_acc_number|patientLabAccession|patient_lab_accession)$/i;
const IDENTIFIER_VALUE_PATTERN = /\b(mrn|accession|medical record)\b/i;

function walkStatisticsPayload(value: unknown, keys: string[], values: string[]): void {
  if (Array.isArray(value)) {
    value.forEach((item) => walkStatisticsPayload(item, keys, values));
    return;
  }
  if (value && typeof value === 'object') {
    Object.entries(value as Record<string, unknown>).forEach(([key, nested]) => {
      keys.push(key);
      walkStatisticsPayload(nested, keys, values);
    });
    return;
  }
  if (typeof value === 'string') values.push(value);
}

export function statisticsPayloadContainsIdentifier(payload: unknown): boolean {
  const keys: string[] = [];
  const values: string[] = [];
  walkStatisticsPayload(payload, keys, values);
  return keys.some((key) => IDENTIFIER_KEY_PATTERN.test(key))
    || values.some((value) => IDENTIFIER_VALUE_PATTERN.test(value));
}
