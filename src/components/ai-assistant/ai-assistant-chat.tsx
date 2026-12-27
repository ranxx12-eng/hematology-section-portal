'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Bot, Loader2, Send, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { AI_ASSISTANT_MAX_MESSAGE_CHARS } from '@/lib/ai-assistant/limits';
import { cn } from '@/lib/utils';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AssistantStatus {
  configured: boolean;
  access?: { modules: string[] };
}

export function AIAssistantChat() {
  const t = useTranslations('aiAssistant');
  const locale = useLocale() === 'ar' ? 'ar' : 'en';
  const [status, setStatus] = useState<AssistantStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const suggestions = useMemo(
    () => [t('suggestPortal'), t('suggestTasks'), t('suggestQc'), t('suggestTat')],
    [t],
  );

  useEffect(() => {
    let cancelled = false;
    async function loadStatus() {
      try {
        const response = await fetch('/api/ai-assistant/status');
        const payload = await response.json() as AssistantStatus & { error?: string };
        if (!response.ok) {
          if (!cancelled) setStatusError(payload.error ?? t('statusError'));
          return;
        }
        if (!cancelled) setStatus(payload);
      } catch {
        if (!cancelled) setStatusError(t('statusError'));
      }
    }
    void loadStatus();
    return () => {
      cancelled = true;
    };
  }, [t]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function sendMessage(text: string) {
    const message = text.trim();
    if (!message || sending || !status?.configured) return;

    setSending(true);
    setError(null);
    setDraft('');
    const nextHistory = messages.slice(-12);
    setMessages((current) => [...current, { role: 'user', content: message }]);

    try {
      const response = await fetch('/api/ai-assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          message,
          history: nextHistory,
        }),
      });
      const payload = await response.json() as { reply?: string; error?: string; code?: string };
      if (!response.ok || !payload.reply) {
        const mapped = payload.code === 'provider_not_configured'
          ? t('notConfigured')
          : payload.code === 'rate_limited'
            ? t('rateLimited')
            : payload.error ?? t('sendError');
        setError(mapped);
        return;
      }
      setMessages((current) => [...current, { role: 'assistant', content: payload.reply as string }]);
    } catch {
      setError(t('sendError'));
    } finally {
      setSending(false);
    }
  }

  const configured = status?.configured === true;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('subtitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-primary" />
            {t('chatTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{t('privacyNotice')}</p>
          </div>

          {statusError ? (
            <p className="text-sm text-destructive">{statusError}</p>
          ) : null}

          {status && !configured ? (
            <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
              <p className="font-medium">{t('notConfiguredTitle')}</p>
              <p className="mt-1 text-muted-foreground">{t('notConfigured')}</p>
            </div>
          ) : null}

          {status?.access?.modules?.length ? (
            <div className="flex flex-wrap gap-2">
              {status.access.modules.map((moduleName) => (
                <Badge key={moduleName} variant="secondary">{moduleName}</Badge>
              ))}
            </div>
          ) : null}

          <div className="flex min-h-[320px] flex-col rounded-xl border border-border bg-muted/20">
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t('emptyState')}</p>
              ) : (
                messages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={cn(
                      'max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap',
                      message.role === 'user'
                        ? 'ms-auto bg-primary text-white'
                        : 'me-auto bg-card border border-border',
                    )}
                  >
                    {message.content}
                  </div>
                ))
              )}
              {sending ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('thinking')}
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>

            <div className="border-t border-border p-3 space-y-3">
              <div className="flex flex-wrap gap-2">
                {suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!configured || sending}
                    onClick={() => void sendMessage(suggestion)}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
              <form
                className="flex flex-col gap-2 sm:flex-row"
                onSubmit={(event) => {
                  event.preventDefault();
                  void sendMessage(draft);
                }}
              >
                <Textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value.slice(0, AI_ASSISTANT_MAX_MESSAGE_CHARS))}
                  placeholder={t('placeholder')}
                  disabled={!configured || sending}
                  className="min-h-[72px] flex-1"
                  dir={locale === 'ar' ? 'rtl' : 'ltr'}
                />
                <div className="flex items-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={messages.length === 0 || sending}
                    onClick={() => {
                      setMessages([]);
                      setError(null);
                    }}
                  >
                    {t('clear')}
                  </Button>
                  <Button type="submit" disabled={!configured || sending || !draft.trim()}>
                    <Send className="h-4 w-4" />
                    {t('send')}
                  </Button>
                </div>
              </form>
              <p className="text-xs text-muted-foreground">
                {t('charCount', { count: draft.length, max: AI_ASSISTANT_MAX_MESSAGE_CHARS })}
              </p>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
