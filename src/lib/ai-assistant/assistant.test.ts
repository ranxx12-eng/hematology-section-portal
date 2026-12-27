import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { resolveAssistantAccess } from '@/lib/ai-assistant/modules';
import { consumeAssistantRateLimit, resetAssistantRateLimitStore } from '@/lib/ai-assistant/rate-limit';
import { parseAssistantChatRequest } from '@/lib/ai-assistant/schema';
import {
  contextContainsForbiddenIdentifier,
  redactSensitiveText,
} from '@/lib/ai-assistant/redact';
import { AI_ASSISTANT_RATE_LIMIT_MAX_REQUESTS } from '@/lib/ai-assistant/limits';
import { ROLE_PERMISSIONS } from '@/lib/permissions/roles';
import { COMMAND_CENTER_NAV_GROUPS } from '@/lib/dashboard/command-center-nav';
import { getServiceScopeContent } from '@/lib/portal-content/service-scope';

afterEach(() => {
  resetAssistantRateLimitStore();
});

describe('AI assistant safeguards', () => {
  it('redacts patient identifiers, emails, and credentials from free text', () => {
    const redacted = redactSensitiveText(
      'Patient MRN: 1234567 email tech@hospital.example password=Secret123 accession 998877',
    );
    expect(redacted).not.toContain('1234567');
    expect(redacted).not.toContain('tech@hospital.example');
    expect(redacted).not.toContain('Secret123');
    expect(redacted).toContain('[redacted]');
  });

  it('rejects oversized or empty chat requests', () => {
    expect(parseAssistantChatRequest({ locale: 'en', message: '' }).ok).toBe(false);
    expect(parseAssistantChatRequest({ locale: 'en', message: 'a'.repeat(2001) }).ok).toBe(false);
    expect(parseAssistantChatRequest({ locale: 'ar', message: 'ما المهام المفتوحة؟' }).ok).toBe(true);
  });

  it('rate-limits repeated assistant requests per user', () => {
    for (let i = 0; i < AI_ASSISTANT_RATE_LIMIT_MAX_REQUESTS; i += 1) {
      expect(consumeAssistantRateLimit('user-1').ok).toBe(true);
    }
    expect(consumeAssistantRateLimit('user-1').ok).toBe(false);
    expect(consumeAssistantRateLimit('user-2').ok).toBe(true);
  });

  it('grants restricted viewers statistics access without clinical row modules they cannot view', () => {
    const access = resolveAssistantAccess(ROLE_PERMISSIONS.restricted_viewer, 'restricted_viewer');
    expect(access.criticalValuesMode).toBe('statistics');
    expect(access.sampleRejectionsMode).toBe('statistics');
    expect(access.modules).toContain('tasks');
    expect(access.modules).not.toContain('risk');
  });

  it('grants lab technologists row-mode aggregates for modules they can view', () => {
    const access = resolveAssistantAccess(ROLE_PERMISSIONS.lab_technologist, 'lab_technologist');
    expect(access.criticalValuesMode).toBe('rows');
    expect(access.sampleRejectionsMode).toBe('rows');
    expect(access.modules).toEqual(expect.arrayContaining(['qc', 'tat', 'training', 'instruments']));
  });

  it('keeps trainee access limited to assigned modules', () => {
    const access = resolveAssistantAccess(ROLE_PERMISSIONS.trainee, 'trainee');
    expect(access.modules).toEqual(['tasks', 'training']);
  });

  it('does not treat operational aggregates as identifier payloads', () => {
    expect(contextContainsForbiddenIdentifier({ tasks: { openCount: 3 } })).toBe(false);
    expect(contextContainsForbiddenIdentifier({ patient_name: 'Example' })).toBe(true);
  });
});

describe('AI assistant integration points', () => {
  it('adds the assistant to sidebar navigation', () => {
    const group = COMMAND_CENTER_NAV_GROUPS.find((item) => item.id === 'grp-ai');
    expect(group?.items.some((item) => item.href === '/ai-assistant')).toBe(true);
  });

  it('updates service scope so the assistant is no longer described as a reserved placeholder', () => {
    expect(getServiceScopeContent('en').implemented.join(' ')).toContain('AI Assistant');
    expect(getServiceScopeContent('en').planned.join(' ')).not.toContain('reserved page');
    expect(getServiceScopeContent('ar').implemented.join(' ')).toContain('مساعد ذكي');
  });

  it('keeps assistant server code on the user session client and off the service-role client', () => {
    const files = [
      'src/app/api/ai-assistant/chat/route.ts',
      'src/app/api/ai-assistant/status/route.ts',
      'src/lib/ai-assistant/context.ts',
      'src/lib/ai-assistant/config.ts',
      'src/lib/ai-assistant/provider.ts',
    ];
    for (const file of files) {
      const source = readFileSync(resolve(file), 'utf8');
      expect(source).not.toMatch(/createAdminClient|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEY/);
    }
    const context = readFileSync(resolve('src/lib/ai-assistant/context.ts'), 'utf8');
    expect(context).not.toMatch(/patient_id|patient_name|patient_acc_number|patient_lab_accession/);
    expect(context).toContain("select(columns)");
    expect(context).toContain('critical_values_statistics');
    expect(context).toContain('sample_rejections_statistics');
  });

  it('replaces the Coming Soon placeholder with a bilingual chat page', () => {
    const page = readFileSync(resolve('src/app/[locale]/(dashboard)/ai-assistant/page.tsx'), 'utf8');
    const chat = readFileSync(resolve('src/components/ai-assistant/ai-assistant-chat.tsx'), 'utf8');
    expect(page).toContain('AIAssistantChat');
    expect(page).not.toContain('Coming Soon');
    expect(chat).toContain("dir={locale === 'ar' ? 'rtl' : 'ltr'}");
    expect(chat).toContain('/api/ai-assistant/chat');
  });
});
