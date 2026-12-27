import 'server-only';

const PLACEHOLDER_PATTERNS = [
  'your-openai-api-key',
  'your-api-key',
  'changeme',
];

function isPlaceholder(value: string | undefined): boolean {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  return PLACEHOLDER_PATTERNS.some((pattern) => normalized.includes(pattern));
}

/** Server-only OpenAI key. Never expose through NEXT_PUBLIC_ variables. */
export function getOpenAiApiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key || isPlaceholder(key)) return null;
  return key;
}

export function isAiProviderConfigured(): boolean {
  return getOpenAiApiKey() !== null;
}

export function getOpenAiModel(): string {
  const model = process.env.OPENAI_MODEL?.trim();
  return model || 'gpt-4o-mini';
}

export function getOpenAiBaseUrl(): string {
  const base = process.env.OPENAI_BASE_URL?.trim();
  return (base || 'https://api.openai.com/v1').replace(/\/+$/, '');
}
