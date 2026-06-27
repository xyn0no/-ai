/**
 * DeepSeek AI API 客户端
 * 使用 Anthropic-compatible /v1/messages 端点
 */

import { CONFIG } from '../config';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function callAI(
  systemPrompt: string,
  messages: ChatMessage[],
  apiKey: string,
  baseUrl?: string,
  signal?: AbortSignal,
): Promise<string> {
  const url = `${baseUrl || CONFIG.ai.baseUrl}/v1/messages`;

  const body = {
    model: CONFIG.ai.model,
    max_tokens: CONFIG.ai.maxTokens,
    system: systemPrompt,
    messages,
  };

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`AI API ${resp.status}: ${errText.slice(0, 200)}`);
  }

  const data = await resp.json();
  const text = data.content?.map((c: any) => c.text || '').join('') || '';
  return text.trim();
}
