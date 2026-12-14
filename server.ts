import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
const GROQ_MODEL_NAME = process.env.GROQ_MODEL?.trim() || 'llama-3.3-70b-versatile';

function getGroqApiKey(): string | null {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key || key === 'MY_GROQ_API_KEY') {
    return null;
  }
  return key;
}

async function callGroqChat(params: {
  apiKey: string;
  systemInstruction: string;
  prompt: string;
  jsonMode?: boolean;
}): Promise<string> {
  const res = await withTimeout(
    () =>
      fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.apiKey}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL_NAME,
          messages: [
            { role: 'system', content: params.systemInstruction },
            { role: 'user', content: params.prompt },
          ],
          temperature: 0.2,
          ...(params.jsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
      }),
    9500
  );

  if (!res.ok) {
    throw new Error(`GROQ_HTTP_${res.status}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim() ?? '';
  if (!text) {
    throw new Error('EMPTY_GROQ_RESPONSE');
  }
  return text;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withTimeout<T>(fn: () => Promise<T>, timeoutMs = 9500): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('UPSTREAM_TIMEOUT'));
    }, timeoutMs);
  });

  try {
    return await Promise.race([fn(), timeoutPromise]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

interface RetrievedPagePayload {
  page: number;
  manual?: string;
  manualLabel?: string;
  citation?: string;
  text: string;
}

interface HistoryPayload {
  machine_id: string;
  date: string;
  error_code: string;
  symptom: string;
  component_replaced: string | null;
  fix_notes: string;
}

interface ChatRequestBody {
  message?: string;
  machineId?: string;
  languageHint?: 'english' | 'roman_urdu' | 'urdu_script';
  machineContext?: {
    id: string;
    type: string;
    risk: number;
    status: string;
    reasons: string[];
    readings: Record<string, number>;
  } | null;
  retrievedPages?: RetrievedPagePayload[];
  matchedHistory?: HistoryPayload[];
}

interface WorkOrderRequestBody {
  machineId?: string;
  risk?: number;
  status?: string;
  reasons?: string[];
  diagnosis?: string;
  nextWorkOrderId?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    const keyPresent = Boolean(ai);
    const liveRequested = req.query.live === '1';

    if (!liveRequested) {
      res.json({ ok: true, keyPresent, model: MODEL_NAME });
      return;
    }

    if (!ai) {
      res.json({
        ok: false,
        keyPresent: false,
        model: MODEL_NAME,
        live: false,
        error: 'GEMINI_API_KEY missing or placeholder',
      });
      return;
    }

    try {
      const response = await withTimeout(
        () =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents: 'Reply with OK.',
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          }),
        9500
      );
      const reply = response.text?.trim() ?? '';
      if (!reply) {
        res.json({
          ok: false,
          keyPresent: true,
          model: MODEL_NAME,
          live: false,
          error: 'Empty response from Gemini',
        });
        return;
      }
      res.json({ ok: true, keyPresent: true, model: MODEL_NAME, live: true });
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Gemini request failed';
      const shortError = raw.replace(/\s+/g, ' ').slice(0, 180);
      res.json({
        ok: false,
        keyPresent: true,
        model: MODEL_NAME,
        live: false,
        error: shortError,
      });
    }
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as ChatRequestBody;
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'Message is required', code: 'BAD_REQUEST' });
      return;
    }

    const ai = getGeminiClient();
    const groqKey = getGroqApiKey();
    if (!ai && !groqKey) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const pages = Array.isArray(body.retrievedPages) ? body.retrievedPages.slice(0, 3) : [];
    const history = Array.isArray(body.matchedHistory) ? body.matchedHistory.slice(0, 3) : [];

    const languageRule =
      body.languageHint === 'urdu_script'
        ? 'The technician wrote in Urdu script. You MUST reply completely in natural Urdu script.'
        : body.languageHint === 'roman_urdu'
          ? 'The technician wrote in Roman Urdu (Urdu written in English letters). You MUST reply completely in clear, practical Roman Urdu.'
          : 'The technician wrote in English. You MUST reply completely in clear, practical English.';

    const manualContext =
      pages.length > 0
        ? pages
            .map((p) => {
              const cite =
                p.citation ||
                (p.manualLabel ? `${p.manualLabel}, p.${p.page}` : `Manual, page ${p.page}`);
              return `--- ${cite} ---\n${p.text}`;
            })
            .join('\n\n')
        : 'NO MATCHING MANUAL PAGES WERE FOUND FOR THIS QUESTION.';

    const historyContext =
      history.length > 0
        ? history
            .map(
              (h) =>
                `Machine ${h.machine_id} (${h.date}, ${h.error_code}): Symptom="${h.symptom}"; Component replaced="${h.component_replaced ?? 'none (inspection/reset only)'}"; Fix="${h.fix_notes}"`
            )
            .join('\n')
        : 'No matching past repair records found.';

    const mc = body.machineContext as
      | (typeof body.machineContext & {
          model?: string;
          age?: number;
          readings?: Record<string, number | undefined>;
        })
      | undefined;

    const readingsText = mc?.readings
      ? Object.entries(mc.readings)
          .filter(([, val]) => typeof val === 'number')
          .map(([k, val]) => `${k}=${val}`)
          .join(', ')
      : '';

    const machineSummary = mc
      ? `Selected Machine: ${mc.id} (${mc.model || `Type ${mc.type}`}, Status: ${mc.status.toUpperCase()}, Risk: ${mc.risk}%). Flagged reasons: ${mc.reasons.join('; ')}. Readings: ${readingsText}.`
      : 'No specific machine selected.';

    const systemInstruction = `You are a senior maintenance engineer helping factory floor technicians in Pakistan (textile, cement, pharma, food).
STRICT GROUNDING RULES:
1. Answer ONLY from the provided Manual Pages and Past Repair History below. Do NOT guess or invent procedures, specifications, or facts not present in the provided manual pages.
2. If the provided Manual Pages do not cover the technician's question (or if no manual pages were retrieved), state clearly in the technician's language that the loaded motor and pump manuals do not cover this question and suggest asking a supervisor instead of guessing.
3. ALWAYS cite the manual inline using the exact citation label above each snippet (for example "ABB motor manual, p.20" or "Pump manual, p.12") for each technical fact or repair step taken from a page.
4. Structure practical floor responses with:
   - Likely Cause
   - Numbered Repair Steps (1, 2, 3...)
   - Safety Warning
   - If a matching past repair is provided, mention it factually (e.g., "M-014 logged error3 on 2015-08-12; comp2 was replaced").
5. Keep answers concise, direct, and practical for a technician standing next to the machine.
6. ${languageRule}`;

    const prompt = `${machineSummary}

RETRIEVED MANUAL PAGES:
${manualContext}

MATCHING PAST REPAIR HISTORY:
${historyContext}

TECHNICIAN QUESTION:
${message}`;

    try {
      if (!ai) {
        throw new Error('GEMINI_UNAVAILABLE');
      }
      const response = await withTimeout(
        () =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
            config: {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          }),
        9500
      );

      const reply = response.text?.trim();
      if (!reply) {
        throw new Error('EMPTY_RESPONSE');
      }

      res.json({ reply, model: MODEL_NAME, provider: 'gemini' });
    } catch (err: unknown) {
      if (groqKey) {
        try {
          const groqReply = await callGroqChat({
            apiKey: groqKey,
            systemInstruction,
            prompt,
          });
          res.json({ reply: groqReply, model: GROQ_MODEL_NAME, provider: 'groq' });
          return;
        } catch {
          // Fall through to structured error response so client uses offline fallback
        }
      }

      const msg = err instanceof Error ? err.message : 'Gemini request failed';
      const status =
        msg === 'UPSTREAM_TIMEOUT'
          ? 504
          : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : msg.includes('503') || msg.includes('UNAVAILABLE')
              ? 503
              : 502;
      res.status(status).json({
        error: msg,
        code:
          status === 504
            ? 'UPSTREAM_TIMEOUT'
            : status === 429
              ? 'RATE_LIMITED'
              : status === 503
                ? 'UPSTREAM_UNAVAILABLE'
                : 'UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/work-order', async (req: Request, res: Response) => {
    const body = req.body as WorkOrderRequestBody;
    const machineId = typeof body.machineId === 'string' ? body.machineId : 'M-001';
    const nextWorkOrderId =
      typeof body.nextWorkOrderId === 'string' ? body.nextWorkOrderId : 'WO-0001';
    const risk = typeof body.risk === 'number' ? body.risk : 50;
    const status = typeof body.status === 'string' ? body.status : 'yellow';
    const reasons = Array.isArray(body.reasons) ? body.reasons : [];
    const diagnosis = typeof body.diagnosis === 'string' ? body.diagnosis : '';

    const ai = getGeminiClient();
    const groqKey = getGroqApiKey();
    if (!ai && !groqKey) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const woSystemInstruction =
      'You are a maintenance planner generating strict JSON work orders for factory technicians. Return a single JSON object matching keys: work_order_id, machine_id, problem, priority, steps (array of strings), assigned_technician, estimated_downtime_hours (number), date.';
    const prompt = `Create a structured maintenance work order in JSON for:
- work_order_id: "${nextWorkOrderId}"
- machine_id: "${machineId}"
- risk_percent: ${risk}
- machine_status: "${status}"
- flagged_reasons: ${JSON.stringify(reasons)}
- diagnosis_context: ${JSON.stringify(diagnosis.slice(0, 1200))}
- date: "${today}"

Rules:
- Set priority to "High" if status is red or risk >= 80, "Medium" if yellow or risk >= 35, else "Low".
- Pick assigned_technician ONLY from: "Ahmed Raza", "Bilal Khan", "Usman Ali", "Imran Shah".
- Provide 3 to 5 clear, practical repair steps in the steps array.
- Set estimated_downtime_hours as a realistic number between 0.5 and 8.`;

    try {
      if (!ai) {
        throw new Error('GEMINI_UNAVAILABLE');
      }
      const response = await withTimeout(
        () =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents: prompt,
            config: {
              systemInstruction:
                'You are a maintenance planner generating strict JSON work orders for factory technicians.',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  work_order_id: { type: Type.STRING },
                  machine_id: { type: Type.STRING },
                  problem: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  steps: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  assigned_technician: { type: Type.STRING },
                  estimated_downtime_hours: { type: Type.NUMBER },
                  date: { type: Type.STRING },
                },
                required: [
                  'work_order_id',
                  'machine_id',
                  'problem',
                  'priority',
                  'steps',
                  'assigned_technician',
                  'estimated_downtime_hours',
                  'date',
                ],
              },
            },
          }),
        9500
      );

      const raw = (response.text ?? '').trim();
      const parsed = JSON.parse(raw);
      res.json({ workOrder: parsed, provider: 'gemini' });
    } catch (err: unknown) {
      if (groqKey) {
        try {
          const groqRaw = await callGroqChat({
            apiKey: groqKey,
            systemInstruction: woSystemInstruction,
            prompt,
            jsonMode: true,
          });
          const groqParsed = JSON.parse(groqRaw);
          res.json({ workOrder: groqParsed, provider: 'groq' });
          return;
        } catch {
          // Fall through so client keeps offline fallback work order
        }
      }

      const msg = err instanceof Error ? err.message : 'Failed to generate work order';
      const codeStatus =
        msg === 'UPSTREAM_TIMEOUT'
          ? 504
          : msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : msg.includes('503') || msg.includes('UNAVAILABLE')
              ? 503
              : 502;
      res.status(codeStatus).json({ error: msg, code: 'WORK_ORDER_ERROR' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FactoryMind AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
