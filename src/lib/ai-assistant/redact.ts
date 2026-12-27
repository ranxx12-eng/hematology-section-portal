const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_PATTERN = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const SAUDI_ID_PATTERN = /\b[12]\d{9}\b/g;
const LONG_NUMERIC_ID_PATTERN = /\b\d{6,}\b/g;
const LABELED_IDENTIFIER_PATTERN =
  /\b(?:mrn|medical\s*record(?:\s*number)?|accession(?:\s*(?:number|no\.?))?|patient\s*(?:id|name)|sample\s*id|رقم\s*الملف|رقم\s*العينة|رقم\s*الهوية)\b[:\s#-]*[A-Z0-9-]{3,}/gi;
const CREDENTIAL_PATTERN =
  /\b(?:password|passwd|api[_-]?key|secret|token|service[_-]?role)\b\s*[:=]\s*\S+/gi;

export const REDACTION_TOKEN = '[redacted]';

export function redactSensitiveText(input: string): string {
  return input
    .replace(CREDENTIAL_PATTERN, REDACTION_TOKEN)
    .replace(LABELED_IDENTIFIER_PATTERN, REDACTION_TOKEN)
    .replace(EMAIL_PATTERN, REDACTION_TOKEN)
    .replace(SAUDI_ID_PATTERN, REDACTION_TOKEN)
    .replace(PHONE_PATTERN, REDACTION_TOKEN)
    .replace(LONG_NUMERIC_ID_PATTERN, REDACTION_TOKEN);
}

export function textContainsSensitiveIdentifier(input: string): boolean {
  return redactSensitiveText(input) !== input;
}

const FORBIDDEN_CONTEXT_KEYS = [
  'patient_id',
  'patient_name',
  'patient_acc_number',
  'patient_lab_accession',
  'patientId',
  'patientName',
  'patientAccNumber',
  'patientLabAccession',
  'mrn',
  'accession',
  'email',
  'phone',
  'password',
  'staff_id',
  'national_id',
];

export function contextContainsForbiddenIdentifier(payload: unknown): boolean {
  const serialized = JSON.stringify(payload).toLowerCase();
  return FORBIDDEN_CONTEXT_KEYS.some((key) => serialized.includes(`"${key.toLowerCase()}"`));
}
