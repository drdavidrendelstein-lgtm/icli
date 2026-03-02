const BASE = '/api';

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error((err as { error?: string }).error ?? res.statusText);
  }
  return res.json();
}

export interface SpineChatResult {
  content: string;
}

export function spineChat(
  messages: { role: 'user' | 'assistant'; content: string }[]
): Promise<SpineChatResult> {
  return post('/spine-chat', { messages });
}

export interface LoopChatResult {
  content: string;
}

export function loopChat(params: {
  messages: { role: 'user' | 'assistant'; content: string }[];
  triggerText: string;
  loopName: string;
  loopType: string;
  spineContext: string;
}): Promise<LoopChatResult> {
  return post('/loop-chat', params);
}

export interface LabelLoopResult {
  type: string;
  name: string;
  initialMessage: string | null;
}

export function labelLoop(params: {
  triggerText: string;
  spineContext: string;
}): Promise<LabelLoopResult> {
  return post('/label-loop', params);
}

export interface SatisfactionResult {
  likely_satisfied: boolean;
  suggestion: string | null;
}

export function checkSatisfaction(params: {
  loopMessages: { role: 'user' | 'assistant'; content: string }[];
  loopName: string;
}): Promise<SatisfactionResult> {
  return post('/check-satisfaction', params);
}
