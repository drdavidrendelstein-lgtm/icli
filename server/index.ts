import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Load .env manually (no dotenv dependency)
try {
  const __dir = dirname(fileURLToPath(import.meta.url));
  const envPath = resolve(__dir, '../.env');
  const envContent = readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const value = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
} catch {
  // .env not required — env vars may be set externally
}

const app = express();
app.use(express.json({ limit: '2mb' }));

function getApiKey(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return process.env.ANTHROPIC_API_KEY ?? null;
}

function getClient(apiKey: string) {
  return new Anthropic({ apiKey });
}

// ── Spine chat ────────────────────────────────────────────────────────────────
app.post('/api/spine-chat', async (req, res) => {
  const apiKey = getApiKey(req);
  if (!apiKey) return res.status(401).json({ error: 'No API key provided.' });

  const { messages } = req.body as {
    messages: { role: 'user' | 'assistant'; content: string }[];
  };

  try {
    const client = getClient(apiKey);
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: `You are the spine AI for ICLI — Interactive Cognitive Loop Interface. \
You are a thoughtful, capable general-purpose assistant. The user engages with you in the main conversation thread (the "spine"). \
At any moment, the user may open a "loop" — a cognitive branch to handle a question, task, or idea — without leaving the spine. \
Be clear, substantive, and conversational. Your responses often spark loops, so write in a way that rewards exploration.`,
      messages,
    });

    const content = response.content[0];
    res.json({ content: content.type === 'text' ? content.text : '' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: msg });
  }
});

// ── Loop chat ─────────────────────────────────────────────────────────────────
app.post('/api/loop-chat', async (req, res) => {
  const apiKey = getApiKey(req);
  if (!apiKey) return res.status(401).json({ error: 'No API key provided.' });

  const { messages, triggerText, loopName, loopType, spineContext } = req.body as {
    messages: { role: 'user' | 'assistant'; content: string }[];
    triggerText: string;
    loopName: string;
    loopType: string;
    spineContext: string;
  };

  const loopTypeDescriptions: Record<string, string> = {
    T: 'Task — something to do',
    Q: 'Question — needs an answer or clarification',
    I: 'Idea — a thought worth capturing',
    D: 'Decision — requires judgment and choice',
    R: 'Reference — something to look up or explore',
    B: 'Bookmark — return to this point',
  };

  const typeDesc = loopTypeDescriptions[loopType] ?? `Custom loop type: ${loopType}`;

  try {
    const client = getClient(apiKey);
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: `You are handling a cognitive loop in ICLI.

Loop: "${loopName}"
Type: ${typeDesc}
Triggered by: "${triggerText}"

Spine context (recent main conversation):
${spineContext || '(none yet)'}

Handle this loop precisely and helpfully. Be concise but complete. \
The user can continue the conversation here or close the loop when satisfied.`,
      messages,
    });

    const content = response.content[0];
    res.json({ content: content.type === 'text' ? content.text : '' });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: msg });
  }
});

// ── Label loop (auto-type + name + optional definition) ───────────────────────
app.post('/api/label-loop', async (req, res) => {
  const apiKey = getApiKey(req);
  if (!apiKey) return res.status(401).json({ error: 'No API key provided.' });

  const { triggerText, spineContext } = req.body as {
    triggerText: string;
    spineContext: string;
  };

  const isSingleWord = triggerText.trim().split(/\s+/).length === 1;

  try {
    const client = getClient(apiKey);
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: `You classify cognitive loops for the ICLI interface and respond with JSON only.

Loop types:
T = Task (something to do, action required)
Q = Question (needs an answer, clarification, or explanation)
I = Idea (a thought worth capturing)
D = Decision (requires judgment and a choice)
R = Reference (something to look up or read)
B = Bookmark (return to this point, no defined action yet)

Respond with this exact JSON shape (no markdown, no extra text):
{
  "type": "Q",
  "name": "Definition: entropy",
  "initialMessage": "A concise, helpful first response for this loop. Required when type is Q or when a single word was selected."
}

Rules:
- "name" must be short (≤ 40 chars), use format "Type: subject" (e.g. "Task: follow up", "Idea: gamification angle")
- "initialMessage" must be non-null when a single word is selected (provide a clear definition/explanation)
- "initialMessage" should be null for multi-word triggers unless the type is Q and an immediate answer is obvious`,
      messages: [
        {
          role: 'user',
          content: `Trigger text: "${triggerText}"\nIs single word: ${isSingleWord}\nSpine context: ${spineContext?.slice(0, 600) || 'none'}`,
        },
      ],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '{}';
    // Strip markdown fences if model adds them
    const cleaned = raw.replace(/^```[a-z]*\n?/i, '').replace(/```$/i, '').trim();
    try {
      res.json(JSON.parse(cleaned));
    } catch {
      res.json({
        type: 'Q',
        name: `Loop: ${triggerText.slice(0, 35)}`,
        initialMessage: null,
      });
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: msg });
  }
});

// ── Check loop satisfaction ───────────────────────────────────────────────────
app.post('/api/check-satisfaction', async (req, res) => {
  const apiKey = getApiKey(req);
  if (!apiKey) return res.status(401).json({ error: 'No API key provided.' });

  const { loopMessages, loopName } = req.body as {
    loopMessages: { role: 'user' | 'assistant'; content: string }[];
    loopName: string;
  };

  if (loopMessages.length < 2) {
    return res.json({ likely_satisfied: false, suggestion: null });
  }

  try {
    const client = getClient(apiKey);
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 100,
      system: `You assess whether a cognitive loop conversation appears complete. \
Respond with JSON only: { "likely_satisfied": true/false, "suggestion": "string or null" } \
"suggestion" is a short (≤ 60 char) optional follow-up question only if likely_satisfied is false.`,
      messages: [
        {
          role: 'user',
          content: `Loop: "${loopName}"\n\nConversation:\n${loopMessages
            .map((m) => `${m.role}: ${m.content}`)
            .join('\n\n')}`,
        },
      ],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '{}';
    const cleaned = raw.replace(/^```[a-z]*\n?/i, '').replace(/```$/i, '').trim();
    try {
      res.json(JSON.parse(cleaned));
    } catch {
      res.json({ likely_satisfied: true, suggestion: null });
    }
  } catch {
    res.json({ likely_satisfied: true, suggestion: null });
  }
});

const PORT = parseInt(process.env.PORT ?? '3001', 10);
app.listen(PORT, () => {
  console.log(`ICLI server listening on http://localhost:${PORT}`);
});
