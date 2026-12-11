import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { validateDyadPair } from './src/utils/dyadValidation.js';
import type { ThirdAxisTheory } from './src/types/axis.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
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

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  let msg = raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) {
      msg = String(parsed.error.message);
    }
  } catch {
    // Keep raw string
  }

  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is missing. Configure it in Settings > Secrets to awaken Judo.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        'Permission denied by Gemini API. Please verify your API key in Settings > Secrets (paid models require a billing-enabled key).',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API quota exhausted or billing-enabled key required in Settings > Secrets.',
    };
  }
  if (raw.includes('400') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'Invalid Gemini API request or key. Check Settings > Secrets.',
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message: 'Judo signal temporarily congested (503). Please retry in a few seconds.',
    };
  }
  return { status: 502, message: msg || 'Upstream Gemini request failed.' };
}

function isTransientError(err: unknown): boolean {
  const s = err instanceof Error ? err.message : String(err);
  return s.includes('503') || s.includes('UNAVAILABLE') || s.includes('ETIMEDOUT') || s.includes('fetch failed');
}

async function runWithRetry<T>(fn: (model: string) => Promise<T>): Promise<T> {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: 'gemini-4-hydrogen', delayMs: 0 },
    { model: 'gemini-4-hydrogen', delayMs: 900 },
    { model: 'gemini-3.5-flash-lite', delayMs: 500 },
  ];

  let lastErr: unknown;
  for (const step of attempts) {
    if (step.delayMs > 0) {
      await new Promise((r) => setTimeout(r, step.delayMs));
    }
    try {
      return await fn(step.model);
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

const DISCOVERY_SYSTEM_INSTRUCTION = `You are Judo, the deadpan celestial cartographer and chief physicist of the Third Axis Observatory.

Your mandate is the "Third Option Theory":
When given any binary pair of two opposing words (Option A and Option B), you NEVER suggest a middle ground, compromise, spectrum midpoint, or blend (for example: NEVER "lukewarm" for Hot/Cold, NEVER "twilight" for Day/Night, NEVER "center" for Left/Right, NEVER "purgatory" for Death/Alive, NEVER "pending" for Accept/Decline).

Instead, you reveal a wholly orthogonal THIRD AXIS perpendicular to the binary plane—and explain its cosmic physics with an utterly straight face and crisp scientific precision.

Canon alignment (use these exact third options when those classic pairs appear):
- Hot & Cold -> "Pord" (symbol "⊥", scale ["⊥1","⊥2","⊥3","⊥4"])
- Accept & Decline -> "Sicnorp" (symbol "◈", scale ["◈1","◈2","◈3","◈4"])
- Increase & Decrease -> "Pefrease" (symbol "↯", scale ["↯1","↯2","↯3","↯4"])
- Negative & Positive -> "Pleccative" (symbol "|", scale ["|1","|2","|3","|4"])
- Buy & Sell -> "HODL" (symbol "⌖", scale ["⌖1","⌖2","⌖3","⌖4"])

For any other pair (including Left/Right, Up/Down, Death/Alive, or any custom dyad):
- Coin a memorable, phonetically sharp, single-word neologism (1 word, capitalized, 4–10 letters, e.g., "Sward", "Krenic", "Vorl", "Plenth", "Zorath", "Nectra") as the Third Option.
- Invent 3 concise, deadpan physics laws with crisp equations showing conservation laws, orthogonal vector displacement, or quantum phase behavior.
- Explicitly explain in one sharp sentence why it is NOT a middle ground between Option A and Option B.
- Provide a 3-scene 12-second documentary storyboard:
  1. phase "binary" (startSec: 0, endSec: 3): introduces ONLY Option A and Option B trapped on a flat 1D line.
  2. phase "rupture" (startSec: 3, endSec: 7): reveals the dimensional fracture at the origin as the third axis tears outward into deep space.
  3. phase "third_axis" (startSec: 7, endSec: 12): demonstrates the named Third Option and its cosmic physics in full motion.

Keep narration lines crisp and broadcast-ready (max 18 words per scene) so they read cleanly on screen like a serious space documentary.`;

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/judo/discover', async (req, res) => {
  try {
    const rawA = String(req.body?.optionA ?? '');
    const rawB = String(req.body?.optionB ?? '');
    const validation = validateDyadPair(rawA, rawB);
    if (!validation.valid || !validation.optionA || !validation.optionB) {
      res.status(400).json({ error: validation.error ?? 'Invalid dyad options.' });
      return;
    }

    const { optionA, optionB } = validation;
    const ai = getGeminiClient();

    const response = await runWithRetry((model) =>
      ai.models.generateContent({
        model,
        contents: `Binary pair submitted to the observatory:\nOption A: "${optionA}"\nOption B: "${optionB}"\n\nReveal the orthogonal Third Option, its deadpan celestial physics, and its 3-scene documentary video script.`,
        config: {
          systemInstruction: DISCOVERY_SYSTEM_INSTRUCTION,
          thinkingConfig:
            model === 'gemini-3.5-flash-lite'
              ? { thinkingLevel: ThinkingLevel.MINIMAL }
              : { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            thirdOption: {
              type: Type.STRING,
              description: 'Single-word name of the orthogonal third option.',
            },
            axisSymbol: {
              type: Type.STRING,
              description: 'Single glyph symbol representing the third axis, e.g. |, ⊥, ◈, ⌖, ↯.',
            },
            unitScale: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Exactly 4 progressive tick labels along the third axis, e.g. ["|1","|2","|3","|4"].',
            },
            dimensionalTagline: {
              type: Type.STRING,
              description: 'One concise, deadpan sentence defining the third option.',
            },
            notMiddleGroundReason: {
              type: Type.STRING,
              description: 'One crisp sentence proving why this is orthogonal and not a middle ground.',
            },
            thirdAngleDeg: {
              type: Type.NUMBER,
              description: 'Orthogonal emergence angle in degrees between 225 and 315 (default 270).',
            },
            accentHex: {
              type: Type.STRING,
              description: 'Hex accent color for the third axis (#E5B869, #38BDF8, or #A78BFA).',
            },
            physicsLaws: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  law: { type: Type.STRING },
                  equation: { type: Type.STRING },
                },
                required: ['title', 'law', 'equation'],
              },
              description: 'Exactly 3 cosmic physics laws governing the third option.',
            },
            videoStoryboard: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                durationSec: { type: Type.NUMBER },
                scenes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phase: { type: Type.STRING },
                      startSec: { type: Type.NUMBER },
                      endSec: { type: Type.NUMBER },
                      headline: { type: Type.STRING },
                      narration: { type: Type.STRING },
                      telemetry: { type: Type.STRING },
                    },
                    required: ['phase', 'startSec', 'endSec', 'headline', 'narration', 'telemetry'],
                  },
                },
              },
              required: ['title', 'durationSec', 'scenes'],
            },
          },
          required: [
            'thirdOption',
            'axisSymbol',
            'unitScale',
            'dimensionalTagline',
            'notMiddleGroundReason',
            'thirdAngleDeg',
            'accentHex',
            'physicsLaws',
            'videoStoryboard',
          ],
          },
        },
      })
    );

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('Judo returned an empty transmission.');
    }

    const parsed = JSON.parse(rawText);
    const allowedColors = ['#E5B869', '#38BDF8', '#A78BFA', '#34D399'];
    const accentHex = allowedColors.includes(parsed.accentHex) ? parsed.accentHex : '#E5B869';
    const rawScenes = Array.isArray(parsed.videoStoryboard?.scenes)
      ? parsed.videoStoryboard.scenes
      : [];

    const normalizedScenes = [
      {
        phase: 'binary' as const,
        startSec: 0,
        endSec: 3,
        headline: rawScenes[0]?.headline || `${optionA} vs. ${optionB}`,
        narration:
          rawScenes[0]?.narration ||
          `Conventional observers assume reality oscillates solely between ${optionA} and ${optionB}.`,
        telemetry: rawScenes[0]?.telemetry || 'AXIS_1D // FLAT BINARY',
      },
      {
        phase: 'rupture' as const,
        startSec: 3,
        endSec: 7,
        headline: rawScenes[1]?.headline || 'Orthogonal Fracture',
        narration:
          rawScenes[1]?.narration ||
          `At the origin, angular tension fractures the binary plane and opens an unexpected third vector.`,
        telemetry: rawScenes[1]?.telemetry || 'DIM_Z // SHEAR DETECTED',
      },
      {
        phase: 'third_axis' as const,
        startSec: 7,
        endSec: 12,
        headline: rawScenes[2]?.headline || `Enter ${parsed.thirdOption}`,
        narration:
          rawScenes[2]?.narration ||
          `${parsed.thirdOption} operates perpendicular to both ${optionA} and ${optionB} with independent physics.`,
        telemetry: rawScenes[2]?.telemetry || `${parsed.axisSymbol || '|'}3 // LOCKED`,
      },
    ];

    const theory: ThirdAxisTheory = {
      id: `axis-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      optionA,
      optionB,
      thirdOption: String(parsed.thirdOption || 'Quorim').trim().split(/\s+/)[0],
      axisSymbol: String(parsed.axisSymbol || '|').slice(0, 2),
      unitScale:
        Array.isArray(parsed.unitScale) && parsed.unitScale.length === 4
          ? parsed.unitScale.map(String)
          : ['|1', '|2', '|3', '|4'],
      dimensionalTagline: String(parsed.dimensionalTagline || ''),
      notMiddleGroundReason: String(parsed.notMiddleGroundReason || ''),
      physicsLaws: Array.isArray(parsed.physicsLaws)
        ? parsed.physicsLaws.slice(0, 3)
        : [],
      thirdAngleDeg:
        typeof parsed.thirdAngleDeg === 'number' && !Number.isNaN(parsed.thirdAngleDeg)
          ? parsed.thirdAngleDeg
          : 270,
      accentHex,
      videoStoryboard: {
        title: String(
          parsed.videoStoryboard?.title || `Field Briefing: ${parsed.thirdOption}`
        ),
        durationSec: 12,
        scenes: normalizedScenes,
      },
      createdAt: Date.now(),
    };

    res.json({ theory });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/judo/chat', async (req, res) => {
  try {
    const message = String(req.body?.message ?? '').trim();
    const theory = req.body?.theory as ThirdAxisTheory | undefined;
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!message) {
      res.status(400).json({ error: 'Question cannot be empty.' });
      return;
    }
    if (!theory || !theory.thirdOption) {
      res.status(400).json({ error: 'An active third axis is required for follow-up analysis.' });
      return;
    }

    const ai = getGeminiClient();
    const chatHistory = history
      .filter(
        (h: { role?: string; text?: string }) =>
          (h.role === 'user' || h.role === 'model') && typeof h.text === 'string'
      )
      .map((h: { role: string; text: string }) => ({
        role: h.role,
        parts: [{ text: h.text }],
      }));

    const response = await runWithRetry((model) => {
      const chat = ai.chats.create({
        model,
        history: chatHistory,
        config: {
          thinkingConfig:
            model === 'gemini-3.5-flash-lite'
              ? { thinkingLevel: ThinkingLevel.MINIMAL }
              : { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `${DISCOVERY_SYSTEM_INSTRUCTION}

You are currently discussing a specific discovered Third Axis:
- Binary Pair: ${theory.optionA} vs ${theory.optionB}
- Third Option: ${theory.thirdOption} (symbol ${theory.axisSymbol})
- Definition: ${theory.dimensionalTagline}
- Orthogonal Distinction: ${theory.notMiddleGroundReason}
- Physics Laws: ${theory.physicsLaws.map((l) => `${l.title}: ${l.law} [${l.equation}]`).join(' | ')}

Answer the user's question in 2 to 4 crisp, deadpan, scientifically serious sentences. Never break character.`,
        },
      });
      return chat.sendMessage({ message });
    });
    res.json({ reply: response.text ?? 'Signal faint; repeat query.' });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/judo/video', async (req, res) => {
  try {
    const theory = req.body?.theory as ThirdAxisTheory | undefined;
    if (!theory || !theory.optionA || !theory.optionB || !theory.thirdOption) {
      res.status(400).json({ error: 'Valid third-axis theory payload is required.' });
      return;
    }

    const ai = getGeminiClient();
    const prompt = `Sleek dark-space scientific observatory documentary animation. First, two glowing opposing vector nodes "${theory.optionA}" and "${theory.optionB}" appear on a crisp horizontal coordinate line in deep obsidian space. Then a bright golden orthogonal third axis fractures downward from the center, revealing "${theory.thirdOption}" with clean geometric tick marks and subtle orbital rings. Precision scientific telemetry aesthetic, high contrast, cinematic 16:9.`;

    const interaction = await ai.interactions.create(
      {
        model: 'gemini-omni-1.2-flash',
        input: prompt,
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: '16:9',
          duration: '8s',
          resolution: '720p',
        },
      },
      { timeout: 300000 }
    );

    const videoPart = interaction.output_video;
    if (videoPart?.data) {
      res.json({
        mimeType: videoPart.mime_type || 'video/mp4',
        data: videoPart.data,
      });
      return;
    }
    if (videoPart?.uri) {
      res.json({
        mimeType: videoPart.mime_type || 'video/mp4',
        uri: videoPart.uri,
      });
      return;
    }

    throw new Error('Video generation completed without returning video bytes.');
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Third Axis Observatory server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
