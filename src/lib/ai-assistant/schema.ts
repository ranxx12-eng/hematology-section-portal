import { z } from 'zod';
import {
  AI_ASSISTANT_MAX_HISTORY_MESSAGES,
  AI_ASSISTANT_MAX_MESSAGE_CHARS,
  AI_ASSISTANT_MAX_TOTAL_CHARS,
} from '@/lib/ai-assistant/limits';

export const assistantChatRequestSchema = z.object({
  locale: z.enum(['en', 'ar']),
  message: z.string().trim().min(1).max(AI_ASSISTANT_MAX_MESSAGE_CHARS),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(AI_ASSISTANT_MAX_MESSAGE_CHARS),
      }),
    )
    .max(AI_ASSISTANT_MAX_HISTORY_MESSAGES)
    .default([]),
});

export type AssistantChatRequest = z.infer<typeof assistantChatRequestSchema>;

export function parseAssistantChatRequest(payload: unknown):
  | { ok: true; data: AssistantChatRequest }
  | { ok: false; error: string } {
  const parsed = assistantChatRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: 'Invalid assistant request.' };
  }

  const totalChars = parsed.data.message.length
    + parsed.data.history.reduce((sum, item) => sum + item.content.length, 0);
  if (totalChars > AI_ASSISTANT_MAX_TOTAL_CHARS) {
    return { ok: false, error: 'Conversation is too long.' };
  }

  return { ok: true, data: parsed.data };
}
