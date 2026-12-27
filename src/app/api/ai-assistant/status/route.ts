import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth/server';
import { isAiProviderConfigured } from '@/lib/ai-assistant/config';
import { resolveAssistantAccess } from '@/lib/ai-assistant/modules';
import { hasSupabaseConfig } from '@/lib/security/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!hasSupabaseConfig()) {
    return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 503 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    configured: isAiProviderConfigured(),
    provider: isAiProviderConfigured() ? 'openai' : null,
    access: resolveAssistantAccess(user.permissions, user.role),
  });
}
