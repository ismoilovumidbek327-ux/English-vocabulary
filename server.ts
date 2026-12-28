import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

let cachedAiClient: GoogleGenAI | null = null;
let cachedAudioClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedAiClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedAudioClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

function getAudioClient(): GoogleGenAI | null {
  const client = getGeminiClient();
  return client ? cachedAudioClient : null;
}

const PRIMARY_TEXT_MODEL = 'gemini-3.5-flash-lite';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';

const MAX_CACHE_ENTRIES = 200;
const pronFeedbackCache = new Map<string, Record<string, unknown>>();

function setCacheEntry(cache: Map<string, Record<string, unknown>>, key: string, value: Record<string, unknown>) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, value);
}

function formatGeminiError(err: unknown, contextLabel: string): { status: number; body: Record<string, unknown> } {
  const msg = err instanceof Error ? err.message : 'Upstream Gemini error';
  const isRateLimit =
    /\b429\b|RESOURCE_EXHAUSTED|rate\s*limit|quota/i.test(msg);
  if (isRateLimit) {
    const isDaily = /per\s*day|daily/i.test(msg);
    const retryMatch = msg.match(/retry\s+(?:in\s+)?([0-9hms.\s]+)/i);
    const retryHint = retryMatch ? retryMatch[1].trim() : '';
    const uzMessage = isDaily
      ? `Kunlik bepul AI limiti tugadi${retryHint ? ` (${retryHint} dan keyin yangilanadi)` : ''}. Hozircha o‘z ovozingizni eshitib UK/US talaffuz bilan solishtirishingiz mumkin. Limitni oshirish uchun Settings > Secrets bo‘limida pullik API kalit tanlang.`
      : `AI so‘rovlar tezligi limitiga yetdi (biroz kuting)${retryHint ? ` — ${retryHint}` : ''}. 15–30 soniyadan keyin qaytadan urinib ko‘ring.`;
    return {
      status: 429,
      body: {
        error: uzMessage,
        code: 'RATE_LIMIT',
        isDailyLimit: isDaily,
        retryHint,
      },
    };
  }

  const isAuthError = /PERMISSION_DENIED|API_KEY_INVALID|\b403\b/i.test(msg);
  if (isAuthError) {
    return {
      status: 403,
      body: {
        error: 'API kalit noto‘g‘ri yoki ruxsat etilmagan. Settings > Secrets bo‘limidan kalitni tekshiring.',
        code: 'AUTH_ERROR',
      },
    };
  }

  return {
    status: 502,
    body: { error: `${contextLabel}: ${msg}` },
  };
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(getGeminiClient()) });
  });

  // 1. Smart AI Teacher — Uzbek explanations, SAT Reading context, collocations, mistake analysis
  app.post('/api/ai/teacher', async (req, res) => {
    const { word, question, weakWords } = req.body ?? {};
    const cleanWord = typeof word === 'string' ? word.trim().slice(0, 80) : '';
    const cleanQuestion = typeof question === 'string' ? question.trim().slice(0, 500) : '';
    const cleanWeak = Array.isArray(weakWords)
      ? weakWords.filter((w): w is string => typeof w === 'string').slice(0, 12)
      : [];

    if (!cleanWord && !cleanQuestion) {
      return res.status(400).json({ error: 'So‘z yoki savol kiriting.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY sozlanmagan. Iltimos, Settings > Secrets bo‘limida API kalitni tekshiring.',
      });
    }

    try {
      const prompt = cleanQuestion
        ? `User's target word: "${cleanWord || 'general SAT vocabulary'}".
Weak words recently missed: ${cleanWeak.join(', ') || 'none'}.
Student question: "${cleanQuestion}"

Respond clearly as an encouraging SAT English & Uzbek vocabulary coach. Explain everything in clear, natural Uzbek while keeping English example terms/sentences in English.`
        : `Explain the English SAT vocabulary word "${cleanWord}" thoroughly for an Uzbek learner.`;

      const interaction = await ai.interactions.create({
        model: PRIMARY_TEXT_MODEL,
        input: prompt,
        system_instruction:
          'You are a world-class SAT Reading & English vocabulary teacher for Uzbek students. All explanations and coaching tips MUST be in natural Uzbek. Keep English words, collocations, and example sentences in accurate English. Never invent fake citations.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              word: { type: 'string' },
              ipa: { type: 'string' },
              pronunciationUz: { type: 'string', description: 'How to pronounce it clearly explained in Uzbek' },
              uzbekMeaning: { type: 'string' },
              detailedExplanationUz: { type: 'string' },
              synonyms: { type: 'array', items: { type: 'string' } },
              antonyms: { type: 'array', items: { type: 'string' } },
              collocations: { type: 'array', items: { type: 'string' } },
              exampleSentences: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    en: { type: 'string' },
                    uz: { type: 'string' },
                  },
                  required: ['en', 'uz'],
                },
              },
              satContextExample: { type: 'string', description: 'A short SAT Reading style passage excerpt containing the word' },
              satTipUz: { type: 'string' },
              weakWordAnalysisUz: { type: 'string' },
            },
            required: [
              'word',
              'ipa',
              'pronunciationUz',
              'uzbekMeaning',
              'detailedExplanationUz',
              'synonyms',
              'antonyms',
              'collocations',
              'exampleSentences',
              'satContextExample',
              'satTipUz',
              'weakWordAnalysisUz',
            ],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'AI javobini tahlil qilib bo‘lmadi.' });
      }
      return res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err, 'AI teacher error');
      console.error('/api/ai/teacher error:', err instanceof Error ? err.message : err);
      return res.status(formatted.status).json(formatted.body);
    }
  });

  // 2. Sentence Creation Challenge — Real AI rubric grading + Uzbek feedback + SAT upgrade
  app.post('/api/ai/check-sentence', async (req, res) => {
    const { word, sentence, uzbekMeaning } = req.body ?? {};
    const cleanWord = typeof word === 'string' ? word.trim().slice(0, 60) : '';
    const cleanSentence = typeof sentence === 'string' ? sentence.trim().slice(0, 420) : '';
    const cleanUz = typeof uzbekMeaning === 'string' ? uzbekMeaning.trim().slice(0, 120) : '';

    if (!cleanWord || cleanSentence.length < 4) {
      return res.status(400).json({ error: 'So‘z va to‘liq gap kiriting.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY sozlanmagan. Iltimos, Settings > Secrets bo‘limida API kalitni tekshiring.',
      });
    }

    try {
      const interaction = await ai.interactions.create({
        model: PRIMARY_TEXT_MODEL,
        input: `Target vocabulary word: "${cleanWord}" (Uzbek meaning: "${cleanUz}").
Student sentence: "${cleanSentence}"

Grade this sentence honestly across 5 criteria (each 0 to 20 points, total 0 to 100):
- grammar
- wordUsage (is "${cleanWord}" actually used correctly and with proper part of speech?)
- context
- structure
- naturalness

Determine tier:
- "sat" if total >= 82 and the sentence demonstrates sophisticated, academic/SAT-level syntax or context.
- "basic" if acceptable/correct (total >= 55).
- "needs_work" if incorrect or missing the target word.

Provide clear, supportive feedback in Uzbek explaining exact mistakes and how to improve.`,
        system_instruction:
          'You are a strict yet encouraging SAT Writing & Vocabulary evaluator for Uzbek learners. Always explain errors and suggestions in natural Uzbek.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              totalScore: { type: 'integer' },
              tier: { type: 'string', enum: ['needs_work', 'basic', 'sat'] },
              usedTargetWord: { type: 'boolean' },
              criteria: {
                type: 'object',
                properties: {
                  grammar: { type: 'integer' },
                  wordUsage: { type: 'integer' },
                  context: { type: 'integer' },
                  structure: { type: 'integer' },
                  naturalness: { type: 'integer' },
                },
                required: ['grammar', 'wordUsage', 'context', 'structure', 'naturalness'],
              },
              feedbackUz: { type: 'string' },
              mistakesUz: { type: 'array', items: { type: 'string' } },
              improvedVersion: { type: 'string' },
              satLevelUpgrade: { type: 'string' },
            },
            required: [
              'totalScore',
              'tier',
              'usedTargetWord',
              'criteria',
              'feedbackUz',
              'mistakesUz',
              'improvedVersion',
              'satLevelUpgrade',
            ],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Gap baholash natijasi o‘qilmadi.' });
      }
      return res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err, 'AI evaluator error');
      console.error('/api/ai/check-sentence error:', err instanceof Error ? err.message : err);
      return res.status(formatted.status).json(formatted.body);
    }
  });

  // 3. Pronunciation Coach — Honest transcript-based evaluation + Uzbek phonetic coaching
  app.post('/api/ai/pronunciation-feedback', async (req, res) => {
    const { targetWord, ipa, recognizedTranscript } = req.body ?? {};
    const cleanTarget = typeof targetWord === 'string' ? targetWord.trim().slice(0, 60) : '';
    const cleanIpa = typeof ipa === 'string' ? ipa.trim().slice(0, 80) : '';
    const cleanSpoken = typeof recognizedTranscript === 'string' ? recognizedTranscript.trim().slice(0, 120) : '';

    if (!cleanTarget) {
      return res.status(400).json({ error: 'Target word required.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY sozlanmagan. Iltimos, Settings > Secrets bo‘limida API kalitni tekshiring.',
      });
    }

    const cacheKey = `${cleanTarget.toLowerCase()}::${cleanSpoken.toLowerCase()}`;
    const cached = pronFeedbackCache.get(cacheKey);
    if (cached) {
      return res.json(cached);
    }

    try {
      const interaction = await ai.interactions.create({
        model: PRIMARY_TEXT_MODEL,
        input: `Target word: "${cleanTarget}" (IPA: ${cleanIpa}).
Browser speech recognition transcript: "${cleanSpoken || '(nothing recognized)'}".

IMPORTANT: You are evaluating ONLY the text transcript produced by browser speech recognition — you do NOT have the raw audio waveform. Be transparent in your Uzbek feedback that this score is an estimate based on the recognized word/spelling match rather than acoustic pitch/formant analysis.

Score honestly:
- wordAccuracy (0–40)
- soundAccuracy (0–30, estimated from close phonetic match between target and recognized text)
- stress (0–20, explain the stressed syllable and give conservative estimate)
- fluency (0–10, estimated conservatively)
Explain specifically in Uzbek which sounds or syllables Uzbek speakers often confuse for "${cleanTarget}" and how to pronounce it properly.`,
        system_instruction:
          'You are an honest English phonetics coach for Uzbek learners. Never claim you heard acoustic audio directly; clearly label scores as speech-recognition estimates. Explain all coaching tips in Uzbek.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              totalScore: { type: 'integer' },
              isEstimated: { type: 'boolean' },
              wordAccuracy: { type: 'integer' },
              soundAccuracy: { type: 'integer' },
              stress: { type: 'integer' },
              fluency: { type: 'integer' },
              ipa: { type: 'string' },
              stressPattern: { type: 'string' },
              soundIssuesUz: { type: 'string' },
              coachingTipUz: { type: 'string' },
            },
            required: [
              'totalScore',
              'isEstimated',
              'wordAccuracy',
              'soundAccuracy',
              'stress',
              'fluency',
              'ipa',
              'stressPattern',
              'soundIssuesUz',
              'coachingTipUz',
            ],
          },
        },
      });

      const parsed = safeJsonParse<Record<string, unknown> | null>(interaction.output_text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Talaffuz tahlili o‘qilmadi.' });
      }
      const payload = { ...parsed, isEstimated: true };
      setCacheEntry(pronFeedbackCache, cacheKey, payload);
      return res.json(payload);
    } catch (err) {
      const formatted = formatGeminiError(err, 'AI pronunciation coach error');
      console.error('/api/ai/pronunciation-feedback error:', err instanceof Error ? err.message : err);
      return res.status(formatted.status).json(formatted.body);
    }
  });

  // 3b. Pronunciation Coach — Real multimodal audio evaluation (records user's voice via MediaRecorder)
  app.post('/api/ai/pronunciation-audio', async (req, res) => {
    const { targetWord, ipa, accent, audioBase64, mimeType } = req.body ?? {};
    const cleanTarget = typeof targetWord === 'string' ? targetWord.trim().slice(0, 60) : '';
    const cleanIpa = typeof ipa === 'string' ? ipa.trim().slice(0, 80) : '';
    const cleanAccent = accent === 'en-GB' ? 'British English (en-GB)' : 'American English (en-US)';
    const rawMime = typeof mimeType === 'string' ? mimeType.split(';')[0].trim().toLowerCase() : 'audio/webm';
    const mimeAlias = rawMime === 'audio/x-m4a' ? 'audio/mp4' : rawMime;
    const allowedMimes = new Set([
      'audio/webm',
      'audio/mp4',
      'audio/ogg',
      'audio/wav',
      'audio/mpeg',
      'audio/mp3',
      'audio/aac',
      'audio/flac',
    ]);
    const cleanMime = allowedMimes.has(mimeAlias) ? mimeAlias : 'audio/webm';

    const cleanAudio =
      typeof audioBase64 === 'string'
        ? audioBase64.replace(/^data:audio\/[^;]+(?:;[^,]+)*;base64,/, '').trim()
        : '';

    if (!cleanTarget) {
      return res.status(400).json({ error: 'Target so‘z ko‘rsatilmagan.' });
    }
    if (!cleanAudio || cleanAudio.length < 200) {
      return res.status(400).json({ error: 'Audio yozib olinmadi. Mikrofonni yoqib, balandroq gapiring.' });
    }
    if (cleanAudio.length > 5_000_000) {
      return res.status(413).json({ error: 'Audio hajmi juda katta. Qisqaroq (1–6 soniya) yozib oling.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY sozlanmagan. Iltimos, Settings > Secrets bo‘limida API kalitni tekshiring.',
      });
    }

    try {
      const audioSchema = {
        type: 'object',
        properties: {
          heardText: { type: 'string' },
          totalScore: { type: 'integer' },
          wordAccuracy: { type: 'integer' },
          soundAccuracy: { type: 'integer' },
          stress: { type: 'integer' },
          fluency: { type: 'integer' },
          ipa: { type: 'string' },
          stressPattern: { type: 'string' },
          soundIssuesUz: { type: 'string' },
          coachingTipUz: { type: 'string' },
        },
        required: [
          'heardText',
          'totalScore',
          'wordAccuracy',
          'soundAccuracy',
          'stress',
          'fluency',
          'ipa',
          'stressPattern',
          'soundIssuesUz',
          'coachingTipUz',
        ],
      };

      const evalPrompt = `You are listening to an Uzbek learner trying to pronounce the English word "${cleanTarget}" (IPA: ${cleanIpa}, target accent: ${cleanAccent}).

Carefully evaluate the actual audio recording:
1. First, set heardText to the exact word(s) you heard (or "(jimjitlik / aniqlanmadi)" if silent or unintelligible).
2. If the recording is silent, mostly noise, or a completely different word, score honestly very low (totalScore 0-25).
3. Otherwise score strictly and constructively:
   - wordAccuracy (0–40): Did the speaker clearly say "${cleanTarget}"?
   - soundAccuracy (0–30): Vowel quality, consonant clarity, ending sounds.
   - stress (0–20): Syllable stress placement and vowel reduction.
   - fluency (0–10): Smoothness, clarity, and natural pace.
   - totalScore: exact sum of the 4 criteria (0–100).
4. Write all explanations (soundIssuesUz, coachingTipUz) in natural, encouraging Uzbek tailored to Uzbek learners (highlight sounds like /θ/, /ð/, /w/-/v/, /æ/, schwa, silent letters, or syllable stress).`;

      let parsed: Record<string, unknown> | null = null;
      let usedEstimateFallback = false;

      // First try direct multimodal audio grading on gemini-3.5-flash-lite (high free-tier quota)
      try {
        const directInteraction = await ai.interactions.create({
          model: PRIMARY_TEXT_MODEL,
          input: [
            { type: 'audio', mime_type: cleanMime, data: cleanAudio },
            { type: 'text', text: evalPrompt },
          ],
          system_instruction:
            'You are an expert English phonetics & pronunciation coach for Uzbek learners. Listen carefully to the uploaded audio clip and score honestly without inflating scores for silence or wrong words. Always write soundIssuesUz and coachingTipUz in clear Uzbek.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: audioSchema,
          },
        });
        parsed = safeJsonParse<Record<string, unknown> | null>(directInteraction.output_text, null);
      } catch (directErr) {
        const directMsg = directErr instanceof Error ? directErr.message : '';
        // If the lite model does not accept raw audio input (400/404), fall back to dedicated gemini-3.5-transcribe + text coaching
        const isUnsupportedAudio = /audio|mime|unsupported|\b400\b|\b404\b/i.test(directMsg);
        if (!isUnsupportedAudio) {
          throw directErr;
        }
        const audioAi = getAudioClient();
        if (!audioAi) {
          throw directErr;
        }
        const transcription = await audioAi.interactions.create({
          model: TRANSCRIBE_MODEL,
          input: [
            { type: 'audio', data: cleanAudio, mime_type: cleanMime },
            { type: 'text', text: 'Transcribe only the spoken English word(s).' },
          ],
          store: false,
        });
        const heard = (transcription.output_text || '').trim();
        usedEstimateFallback = true;
        const textEval = await ai.interactions.create({
          model: PRIMARY_TEXT_MODEL,
          input: `Target word: "${cleanTarget}" (IPA: ${cleanIpa}, accent: ${cleanAccent}).
Transcribed speech from user's audio recording: "${heard || '(jimjitlik / aniqlanmadi)'}".
Score honestly (wordAccuracy 0-40, soundAccuracy 0-30, stress 0-20, fluency 0-10) and explain sound issues and coaching tips in clear Uzbek.`,
          system_instruction:
            'You are an honest English phonetics coach for Uzbek learners. Set heardText to the provided transcription and note clearly that scores reflect transcription match. Always write soundIssuesUz and coachingTipUz in Uzbek.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: audioSchema,
          },
        });
        parsed = safeJsonParse<Record<string, unknown> | null>(textEval.output_text, null);
        if (parsed && !parsed.heardText) {
          parsed.heardText = heard;
        }
      }

      if (!parsed) {
        return res.status(502).json({ error: 'Audio talaffuz tahlili o‘qilmadi. Qaytadan urinib ko‘ring.' });
      }

      const wordAccuracy = Math.max(0, Math.min(40, Math.round(Number(parsed.wordAccuracy) || 0)));
      const soundAccuracy = Math.max(0, Math.min(30, Math.round(Number(parsed.soundAccuracy) || 0)));
      const stress = Math.max(0, Math.min(20, Math.round(Number(parsed.stress) || 0)));
      const fluency = Math.max(0, Math.min(10, Math.round(Number(parsed.fluency) || 0)));
      const totalScore = Math.max(0, Math.min(100, wordAccuracy + soundAccuracy + stress + fluency));

      return res.json({
        ...parsed,
        wordAccuracy,
        soundAccuracy,
        stress,
        fluency,
        totalScore,
        isEstimated: usedEstimateFallback,
      });
    } catch (err) {
      const formatted = formatGeminiError(err, 'AI audio tahlil xatosi');
      console.error('/api/ai/pronunciation-audio error:', err instanceof Error ? err.message : err);
      return res.status(formatted.status).json(formatted.body);
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vocabulary World RPG server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
