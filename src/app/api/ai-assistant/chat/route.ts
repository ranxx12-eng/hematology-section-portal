import { NextResponse } from 'next/server';
import { getSessionUser, logServerAudit } from '@/lib/auth/server';
import { isAiProviderConfigured } from '@/lib/ai-assistant/config';
import { buildAssistantPortalContext } from '@/lib/ai-assistant/context';
import { completeAssistantChat, AssistantProviderError } from '@/lib/ai-assistant/provider';
import { buildAssistantSystemPrompt } from '@/lib/ai-assistant/prompt';
import { consumeAssistantRateLimit } from '@/lib/ai-assistant/rate-limit';
import { redactSensitiveText } from '@/lib/ai-assistant/redact';
import { parseAssistantChatRequest } from '@/lib/ai-assistant/schema';
import { createClient } from '@/lib/supabase/server';
import { hasSupabaseConfig } from '@/lib/security/env';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    if (!hasSupabaseConfig()) {
      return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
    }

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!isAiProviderConfigured()) {
      return NextResponse.json(
        {
          error: 'AI provider is not configured.',
          code: 'provider_not_configured',
        },
        { status: 503 },
      );
    }

    const rate = consumeAssistantRateLimit(user.id);
    if (!rate.ok) {
      return NextResponse.json(
        {
          error: 'Too many assistant requests. Please wait and try again.',
          code: 'rate_limited',
          retryAfterSec: rate.retryAfterSec,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rate.retryAfterSec) },
        },
      );
    }

    const payload = await request.json().catch(() => null);
    const parsed = parseAssistantChatRequest(payload);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error, code: 'invalid_request' }, { status: 400 });
    }

    const supabase = await createClient();
    const context = await buildAssistantPortalContext(supabase, user);
    const history = parsed.data.history.map((item) => ({
      role: item.role,
      content: redactSensitiveText(item.content),
    }));
    const message = redactSensitiveText(parsed.data.message);

    const reply = await completeAssistantChat([
      { role: 'system', content: buildAssistantSystemPrompt(parsed.data.locale, context) },
      ...history,
      { role: 'user', content: message },
    ]);

    await logServerAudit({
      userId: user.id,
      role: user.role,
      module: 'ai_assistant',
      action: 'chat',
      success: true,
      metadata: {
        locale: parsed.data.locale,
        modules: context.access.modules,
      },
    });

    return NextResponse.json({
      reply: redactSensitiveText(reply),
      modules: context.access.modules,
    });
  } catch (error) {
    if (error instanceof AssistantProviderError) {
      return NextResponse.json(
        { error: error.message, code: 'provider_error' },
        { status: 502 },
      );
    }
    return NextResponse.json({ error: 'Unable to complete the assistant request.' }, { status: 500 });
  }
}
