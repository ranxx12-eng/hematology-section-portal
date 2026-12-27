import {
  AI_ASSISTANT_RATE_LIMIT_MAX_REQUESTS,
  AI_ASSISTANT_RATE_LIMIT_WINDOW_MS,
} from '@/lib/ai-assistant/limits';

const buckets = new Map<string, number[]>();

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function consumeAssistantRateLimit(
  key: string,
  now = Date.now(),
): RateLimitResult {
  const windowStart = now - AI_ASSISTANT_RATE_LIMIT_WINDOW_MS;
  const recent = (buckets.get(key) ?? []).filter((stamp) => stamp > windowStart);

  if (recent.length >= AI_ASSISTANT_RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0] ?? now;
    buckets.set(key, recent);
    return {
      ok: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((oldest + AI_ASSISTANT_RATE_LIMIT_WINDOW_MS - now) / 1000)),
    };
  }

  recent.push(now);
  buckets.set(key, recent);
  return {
    ok: true,
    remaining: AI_ASSISTANT_RATE_LIMIT_MAX_REQUESTS - recent.length,
    retryAfterSec: 0,
  };
}

export function resetAssistantRateLimitStore(): void {
  buckets.clear();
}
