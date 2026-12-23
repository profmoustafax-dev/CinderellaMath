import crypto from 'crypto';
import dns from 'dns';
import { GoogleGenAI, Modality, ThinkingLevel } from '@google/genai';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

// Ensure Node 22 (especially Vercel fra1) prefers IPv4 to avoid IPv6 WebSocket stalls
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // Ignore on runtimes where setDefaultResultOrder is unavailable
}

const EGYPTIAN_LIVE_VOICE = 'ar-eg-training-5'; // 28yo native Egyptian Arabic female, warm & engaging studio voice

function getLiveGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

/**
 * Expands Prep 1 Science chemical formulas & SI units into clean spoken English words
 * BEFORE wrapping in <read>...</read>, so gemini-4-live pronounces them naturally.
 */
export function normalizeScienceSpeech(raw: string): string {
  const replacements: Array<[RegExp, string]> = [
    [/Ca\(OH\)[₂2]/g, 'calcium hydroxide'],
    [/CaCO[₃3]/g, 'calcium carbonate'],
    [/H[₂2]SO[₄4]/g, 'sulfuric acid'],
    [/NaHCO[₃3]/g, 'sodium bicarbonate'],
    [/NaOH/g, 'sodium hydroxide'],
    [/\bNaCl\b/g, 'sodium chloride'],
    [/\bHCl\b/g, 'H C L'],
    [/H[₂2]O/g, 'H two O'],
    [/CO[₂2]/g, 'C O two'],
    [/NH[₃3]/g, 'ammonia'],
    [/CH[₄4]/g, 'methane'],
    [/\bO[₂2]\b/g, 'O two'],
    [/\bN[₂2]\b/g, 'N two'],
    [/\bH[₂2]\b/g, 'H two'],
    [/\bCl[₂2]\b/g, 'C L two'],
    [/\bpH\b/g, 'P H'],
    [/m\/s[²2]/gi, 'meters per second squared'],
    [/g\/cm[³3]/gi, 'grams per cubic centimeter'],
    [/kg\/m[³3]/gi, 'kilograms per cubic meter'],
    [/cm[³3]/gi, 'cubic centimeters'],
    [/m[³3]/gi, 'cubic meters'],
    [/2n[²2]/gi, 'two n squared'],
  ];

  let out = raw;
  for (const [pattern, spoken] of replacements) {
    out = out.replace(pattern, spoken);
  }
  return out;
}

/**
 * Expands Prep 1 Mathematics notation (powers, fractions, negatives, angles, geometry & set symbols)
 * into clean speakable bilingual wording BEFORE wrapping in <read>...</read>.
 */
export function normalizeMathSpeech(raw: string): string {
  const replacements: Array<[RegExp, string]> = [
    [/∠\s*([A-Z]{1,3})/g, 'angle $1'],
    [/△\s*([A-Z]{3})/g, 'triangle $1'],
    [/(\d+)\s*°\s*(\d+)\s*['′]/g, '$1 degrees and $2 minutes'],
    [/(\d+)\s*°/g, '$1 degrees'],
    [/x̄/g, 'x bar'],
    [/∑/g, 'sum of '],
    [/∵/g, 'since '],
    [/∴/g, 'therefore '],
    [/([a-zA-Z])\s*²/g, '$1 squared'],
    [/([a-zA-Z])\s*³/g, '$1 cubed'],
    [/(\d+)\s*²/g, '$1 squared'],
    [/(\d+)\s*³/g, '$1 cubed'],
    [/\|([^|]+)\|/g, 'absolute value of $1'],
    [/(\d+)\s*\/\s*(\d+)/g, '$1 over $2'],
    [/(^|[\s(،:])-\s*(\d+(?:\.\d+)?)/g, '$1negative $2'],
    [/(\d+(?:\.\d+)?)\s*%/g, '$1 percent'],
    [/∥/g, ' is parallel to '],
    [/⊥/g, ' is perpendicular to '],
    [/∉/g, ' does not belong to '],
    [/∈/g, ' belongs to '],
    [/⊄/g, ' is not a subset of '],
    [/⊂/g, ' is a subset of '],
    [/∪/g, ' union '],
    [/∩/g, ' intersection '],
    [/∅/g, ' empty set phi '],
    [/≠/g, ' does not equal '],
    [/≤/g, ' less than or equal to '],
    [/≥/g, ' greater than or equal to '],
    [/\{([^}]+)\}/g, 'the set $1'],
    [/÷/g, ' divided by '],
    [/×/g, ' times '],
    [/\+/g, ' plus '],
    [/=/g, ' equals '],
    [/\s-\s/g, ' minus '],
    [/—/g, '، '],
    [/(\d+)([a-zA-Z])\b/g, '$1 $2'],
    [/[()]/g, ' '],
    [/\bQ\b/g, 'Q'],
    [/\bZ\b/g, 'Z'],
    [/\bN\b/g, 'N'],
  ];

  let out = raw;
  for (const [pattern, spoken] of replacements) {
    out = out.replace(pattern, spoken);
  }
  return out;
}

function sanitizeSpeechText(raw: string): string {
  const stripped = raw
    .replace(/<lang[^>]*>([\s\S]*?)<\/lang>/gi, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return normalizeMathSpeech(normalizeScienceSpeech(stripped))
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3500);
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function pcmToWavBuffer(pcmBuf: Buffer, sampleRate = 24000): Buffer {
  if (pcmBuf.length >= 12 && pcmBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return pcmBuf;
  }
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuf.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuf]);
}

interface CachedAudioClip {
  buf: Buffer;
  contentType: 'audio/wav' | 'audio/mpeg';
  engine: 'gemini-4-live' | 'msedge-tts';
}

const MAX_SERVER_TTS_CACHE = 200;
const serverTtsCache = new Map<string, CachedAudioClip>();

function getTtsCacheKey(mode: 'ar-EG' | 'en-US', text: string): string {
  return crypto.createHash('sha256').update(`v5:${mode}:${text}`).digest('hex');
}

function getServerTtsCache(key: string): CachedAudioClip | undefined {
  const hit = serverTtsCache.get(key);
  if (!hit) return undefined;
  serverTtsCache.delete(key);
  serverTtsCache.set(key, hit);
  return hit;
}

function setServerTtsCache(key: string, clip: CachedAudioClip): void {
  if (serverTtsCache.has(key)) serverTtsCache.delete(key);
  serverTtsCache.set(key, clip);
  if (serverTtsCache.size > MAX_SERVER_TTS_CACHE) {
    const oldest = serverTtsCache.keys().next().value;
    if (oldest) serverTtsCache.delete(oldest);
  }
}

function splitSpeechChunks(text: string, maxChars = 150): string[] {
  const sentences = text
    .split(/(?<=[.!؟?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  for (const s of sentences) {
    if (!current) {
      if (s.length > maxChars) {
        const parts = s.split(/(?<=[،,;:])\s+/);
        let acc = '';
        for (const p of parts) {
          if (acc && acc.length + 1 + p.length > maxChars) {
            chunks.push(acc.trim());
            acc = p;
          } else {
            acc = acc ? `${acc} ${p}` : p;
          }
        }
        if (acc.trim()) chunks.push(acc.trim());
      } else {
        current = s;
      }
    } else if (current.length + 1 + s.length <= maxChars) {
      current = `${current} ${s}`;
    } else {
      chunks.push(current.trim());
      current = s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text];
}

async function synthesizeEgyptianLiveChunkPcm(liveAi: GoogleGenAI, chunkText: string): Promise<Buffer> {
  const pcmChunks: Buffer[] = [];

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    let sessionRef: { close?: () => void } | null = null;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      try {
        sessionRef?.close?.();
      } catch {}
      if (err) reject(err);
      else resolve();
    };

    const timeout = setTimeout(() => {
      if (pcmChunks.length > 0) finish();
      else finish(new Error('Gemini Live TTS chunk timed out'));
    }, 26000);

    void liveAi.live
      .connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: EGYPTIAN_LIVE_VOICE },
            },
          },
          systemInstruction:
            'You are Nora (نورا), a warm Egyptian older sister from Cairo reading a study note to her 13-year-old sister Cinderella. ' +
            'Your ONLY job is to read the exact text inside <read>...</read> aloud verbatim from start to finish in authentic, natural Cairo Egyptian Arabic accent (عامية مصرية قاهرية أصيلة زي أهل القاهرة — not formal MSA/فصحى, pronounce colloquial ق as Egyptian glottal ء, ج as hard Egyptian G, and read embedded English academic terms in crisp clear English). ' +
            'NEVER converse, NEVER answer questions inside the text, NEVER stop early, NEVER add greetings or commentary before or after—read ONLY the exact text inside <read>...</read>.',
        },
        callbacks: {
          onmessage: (msg: {
            serverContent?: {
              modelTurn?: { parts?: Array<{ inlineData?: { data?: string } }> };
              turnComplete?: boolean;
            };
          }) => {
            for (const part of msg.serverContent?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                pcmChunks.push(Buffer.from(part.inlineData.data, 'base64'));
              }
            }
            if (msg.serverContent?.turnComplete) {
              finish();
            }
          },
          onerror: (err: unknown) => {
            const msg = err instanceof Error ? err.message : String((err as { message?: string })?.message || err);
            finish(new Error(msg));
          },
          onclose: () => {
            finish();
          },
        },
      })
      .then((session) => {
        sessionRef = session;
        if (settled) {
          try {
            session.close();
          } catch {}
          return;
        }
        session.sendClientContent({
          turns: [{ role: 'user', parts: [{ text: `<read>${chunkText}</read>` }] }],
          turnComplete: true,
        });
      })
      .catch((err) => {
        finish(err instanceof Error ? err : new Error(String(err)));
      });
  });

  const pcmBuf = Buffer.concat(pcmChunks);
  if (pcmBuf.length < 1024) {
    throw new Error('Empty or truncated PCM returned by gemini-4-live');
  }
  return pcmBuf;
}

async function synthesizeEgyptianLiveChunkWithRetry(
  liveAi: GoogleGenAI,
  chunkText: string
): Promise<Buffer> {
  // v2.1 completeness check: at 24kHz 16-bit mono PCM (48 KB/s), ~1050 bytes/char catches truncated turns
  const minExpectedBytes = Math.max(12000, Math.round(chunkText.length * 1050));
  let bestPcm: Buffer | null = null;
  let lastErr: unknown = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const pcm = await synthesizeEgyptianLiveChunkPcm(liveAi, chunkText);
      if (!bestPcm || pcm.length > bestPcm.length) {
        bestPcm = pcm;
      }
      if (pcm.length >= minExpectedBytes) {
        return pcm;
      }
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 450 * attempt));
      }
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 550 * attempt));
      }
    }
  }

  if (bestPcm && bestPcm.length >= 1024) {
    return bestPcm;
  }
  throw lastErr instanceof Error ? lastErr : new Error('Gemini Live chunk failed after 3 attempts');
}

/**
 * Primary Dynamic Egyptian Arabic Voice Engine (v2.1 Zero-Cutoff Hardened):
 * Splits long text into natural sentence chunks (<= 150 chars), verifies PCM completeness
 * with up to 3x retries (keeping the longest/complete attempt), joins with 200ms breath gap,
 * and appends 450ms trailing silence before WAV wrapping so mobile decoders never clip the final word.
 */
async function synthesizeEgyptianLiveWav(text: string): Promise<Buffer> {
  const liveAi = getLiveGeminiClient();
  if (!liveAi) {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const chunks = splitSpeechChunks(text, 150);
  const pauseBuf = Buffer.alloc(Math.round(24000 * 2 * 0.2)); // 200ms natural breath
  const trailingSilenceBuf = Buffer.alloc(Math.round(24000 * 2 * 0.45)); // 450ms zero-cutoff tail silence
  const buffers: Buffer[] = [];

  for (const chunk of chunks) {
    const pcm = await synthesizeEgyptianLiveChunkWithRetry(liveAi, chunk);
    if (buffers.length > 0) buffers.push(pauseBuf);
    buffers.push(pcm);
  }

  buffers.push(trailingSilenceBuf);
  return pcmToWavBuffer(Buffer.concat(buffers), 24000);
}

/**
 * Edge Neural TTS (`msedge-tts@^2.1.1`):
 * Primary for standalone English Science terms (`en-US-JennyNeural`, `-8%`),
 * and strictly emergency fallback ONLY (`ar-EG-SalmaNeural`, `-6%`) if Gemini Live fails.
 */
async function synthesizeEdgeTtsMp3(text: string, mode: 'ar-EG' | 'en-US'): Promise<Buffer> {
  const voice = mode === 'en-US' ? 'en-US-JennyNeural' : 'ar-EG-SalmaNeural';
  const rate = mode === 'en-US' ? '-8%' : '-6%';

  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 10000,
    synthesisTimeoutMs: 18000,
  });

  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(text), { rate });

    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      audioStream.on('data', (chunk: Buffer | Uint8Array) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on('end', () => resolve());
      audioStream.on('close', () => resolve());
      audioStream.on('error', (err: Error) => reject(err));
    });

    const mp3Buf = Buffer.concat(chunks);
    if (mp3Buf.length < 256) {
      throw new Error('Empty audio stream returned by msedge-tts');
    }
    return mp3Buf;
  } finally {
    try {
      tts.close();
    } catch {}
  }
}

export interface TtsHandlerResult {
  status: number;
  contentType?: 'audio/wav' | 'audio/mpeg';
  buffer?: Buffer;
  headers?: Record<string, string>;
  json?: Record<string, unknown>;
}

export function getTtsHealthInfo() {
  return {
    ttsEngine: 'gemini-4-live + msedge-tts',
    ttsVoices: { ar: EGYPTIAN_LIVE_VOICE, en: 'en-US-JennyNeural' },
    ttsCachedClips: serverTtsCache.size,
  };
}

export async function handleTtsRequest(body: unknown): Promise<TtsHandlerResult> {
  try {
    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const rawText = typeof payload.text === 'string' ? payload.text : '';
    const mode: 'ar-EG' | 'en-US' = payload.mode === 'en-US' ? 'en-US' : 'ar-EG';
    const cleanText = sanitizeSpeechText(rawText);

    if (!cleanText) {
      return {
        status: 400,
        json: { code: 'INVALID_INPUT', error: 'Missing text for TTS.' },
      };
    }

    const cacheKey = getTtsCacheKey(mode, cleanText);
    const cached = getServerTtsCache(cacheKey);
    if (cached) {
      return {
        status: 200,
        contentType: cached.contentType,
        buffer: cached.buf,
        headers: {
          'Cache-Control': 'public, max-age=604800',
          'X-TTS-Cache': 'HIT',
          'X-TTS-Engine': cached.engine,
        },
      };
    }

    let clip: CachedAudioClip;

    if (mode === 'en-US') {
      const mp3Buf = await synthesizeEdgeTtsMp3(cleanText, 'en-US');
      clip = { buf: mp3Buf, contentType: 'audio/mpeg', engine: 'msedge-tts' };
    } else {
      // Primary: Authentic Cairo Egyptian Arabic female voice via gemini-4-live (ar-eg-training-5)
      try {
        const wavBuf = await synthesizeEgyptianLiveWav(cleanText);
        clip = { buf: wavBuf, contentType: 'audio/wav', engine: 'gemini-4-live' };
      } catch (liveErr) {
        console.warn(
          '[/api/tts] gemini-4-live emergency fallback to msedge-tts:',
          liveErr instanceof Error ? liveErr.message : String(liveErr)
        );
        const mp3Buf = await synthesizeEdgeTtsMp3(cleanText, 'ar-EG');
        clip = { buf: mp3Buf, contentType: 'audio/mpeg', engine: 'msedge-tts' };
      }
    }

    setServerTtsCache(cacheKey, clip);

    return {
      status: 200,
      contentType: clip.contentType,
      buffer: clip.buf,
      headers: {
        'Cache-Control': 'public, max-age=604800',
        'X-TTS-Cache': 'MISS',
        'X-TTS-Engine': clip.engine,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'TTS generation failed';
    console.warn('[/api/tts] Error:', message);
    return {
      status: 502,
      json: { code: 'TTS_UPSTREAM_ERROR', error: message },
    };
  }
}
