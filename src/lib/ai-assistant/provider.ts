import 'server-only';

import {
  getOpenAiApiKey,
  getOpenAiBaseUrl,
  getOpenAiModel,
} from '@/lib/ai-assistant/config';
import {
  AI_ASSISTANT_MAX_OUTPUT_TOKENS,
  AI_ASSISTANT_PROVIDER_TIMEOUT_MS,
} from '@/lib/ai-assistant/limits';

export interface AssistantChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class AssistantProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssistantProviderError';
  }
}

export async function completeAssistantChat(
  messages: AssistantChatMessage[],
): Promise<string> {
  const apiKey = getOpenAiApiKey();
  if (!apiKey) {
    throw new AssistantProviderError('AI provider is not configured.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_ASSISTANT_PROVIDER_TIMEOUT_MS);

  try {
    const response = await fetch(`${getOpenAiBaseUrl()}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: getOpenAiModel(),
        temperature: 0.2,
        max_tokens: AI_ASSISTANT_MAX_OUTPUT_TOKENS,
        messages,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new AssistantProviderError('The AI provider could not complete this request.');
    }

    const payload = await response.json() as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = payload.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new AssistantProviderError('The AI provider returned an empty reply.');
    }
    return content;
  } catch (error) {
    if (error instanceof AssistantProviderError) throw error;
    throw new AssistantProviderError('The AI provider could not complete this request.');
  } finally {
    clearTimeout(timeout);
  }
}
