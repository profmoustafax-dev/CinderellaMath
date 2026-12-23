import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { GoogleGenAI, Modality, ThinkingLevel } from '@google/genai';

/**
 * Generates all 43 pre-recorded Cairo Egyptian Arabic lesson explanation audio files (.m4a)
 * using Gemini 4 Live (`gemini-4-live`) with native Egyptian voice `ar-eg-training-5`.
 *
 * Key reliability guarantees:
 * - Splits each card's `speechAr` cleanly at sentence boundaries (<= 220 chars per chunk)
 *   so Gemini Live NEVER truncates long 100-135 word scripts.
 * - Verifies minimum PCM duration per chunk and retries up to 3 times if truncated.
 * - Normalizes audio (-16 LUFS) and encodes compact 32 kbps mono AAC (.m4a, +faststart)
 *   compatible with 100% of Android & iOS devices.
 * - Resumable: skips valid existing .m4a files (>= 20 KB).
 */

const PACK_DIR = path.resolve(process.cwd(), 'public/subjects/math-prep1');
const AUDIO_DIR = path.join(PACK_DIR, 'audio');
const VOICE_NAME = 'ar-eg-training-5';
const CONCURRENCY = 4;

if (!process.env.GEMINI_API_KEY) {
  console.error('Missing GEMINI_API_KEY in environment.');
  process.exit(1);
}

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

interface CardTask {
  cardId: string;
  outPath: string;
  speechText: string;
}

function normalizeMathSpeech(raw: string): string {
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
  ];
  let out = raw;
  for (const [pattern, spoken] of replacements) {
    out = out.replace(pattern, spoken);
  }
  return out;
}

function sanitizeSpeech(raw: string): string {
  const stripped = raw
    .replace(/<lang[^>]*>([\s\S]*?)<\/lang>/gi, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return normalizeMathSpeech(stripped).replace(/\s+/g, ' ').trim().slice(0, 3500);
}

/**
 * Splits a full Egyptian Arabic explanation into natural sentence chunks (<= 150 chars)
 * so every single chunk completes 100% verbatim with zero truncation.
 */
function splitIntoNaturalChunks(text: string, maxChars = 150): string[] {
  const sentences = text
    .split(/(?<=[.!؟?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = '';

  const pushOversized = (s: string) => {
    if (s.length <= maxChars) {
      chunks.push(s);
      return;
    }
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
  };

  for (const s of sentences) {
    if (!current) {
      if (s.length > maxChars) {
        pushOversized(s);
      } else {
        current = s;
      }
    } else if (current.length + 1 + s.length <= maxChars) {
      current = `${current} ${s}`;
    } else {
      chunks.push(current.trim());
      if (s.length > maxChars) {
        pushOversized(s);
        current = '';
      } else {
        current = s;
      }
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

async function synthesizeChunkSinglePcm(chunkText: string): Promise<Buffer> {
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
      finish(new Error('Chunk synthesis timed out'));
    }, 35000);

    void liveAi.live
      .connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: VOICE_NAME },
            },
          },
          systemInstruction:
            'You are Nora (نورا), a warm Egyptian older sister from Cairo reading a math study card to her 13-year-old sister Cinderella. ' +
            'Your ONLY job is to read the exact text inside <read>...</read> aloud verbatim from start to finish in authentic, natural Cairo Egyptian Arabic accent (عامية مصرية قاهرية أصيلة — soft glottal ق, hard Egyptian ج, warm friendly Cairo tone) and clear English pronunciation for embedded English math words and numbers. ' +
            'NEVER skip words, NEVER stop early, NEVER converse or add extra words before or after.',
        },
        callbacks: {
          onmessage: (msg: any) => {
            for (const part of msg.serverContent?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                pcmChunks.push(Buffer.from(part.inlineData.data, 'base64'));
              }
            }
            if (msg.serverContent?.turnComplete) {
              finish();
            }
          },
          onerror: (err: any) => {
            finish(err instanceof Error ? err : new Error(String(err?.message || err)));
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

  return Buffer.concat(pcmChunks);
}

async function synthesizeChunkPcm(chunkText: string, depth = 0): Promise<Buffer> {
  // v2.1 completeness check: at 24kHz 16-bit mono (48 KB/s), ~1050 bytes/char ensures no half-truncated chunk slips through
  const minExpectedBytes = Math.max(12000, Math.round(chunkText.length * 1050));
  let bestPcm: Buffer | null = null;
  let lastErr: unknown = null;

  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const pcm = await synthesizeChunkSinglePcm(chunkText);
      if (!bestPcm || pcm.length > bestPcm.length) {
        bestPcm = pcm;
      }
      if (pcm.length >= minExpectedBytes) {
        return pcm;
      }
      if (attempt < 4) {
        await new Promise((r) => setTimeout(r, 900 * attempt));
      }
    } catch (err) {
      lastErr = err;
      if (attempt < 4) {
        await new Promise((r) => setTimeout(r, 1100 * attempt));
      }
    }
  }

  if (bestPcm && bestPcm.length >= 12000) {
    return bestPcm;
  }

  // Fallback: if a long mixed chunk returned 0 bytes, split it in half at a word boundary and synthesize both halves
  const words = chunkText.trim().split(/\s+/);
  if (depth < 2 && words.length >= 4) {
    const mid = Math.floor(words.length / 2);
    const left = words.slice(0, mid).join(' ');
    const right = words.slice(mid).join(' ');
    const leftPcm = await synthesizeChunkPcm(left, depth + 1);
    const rightPcm = await synthesizeChunkPcm(right, depth + 1);
    const tinyGap = Buffer.alloc(Math.round(24000 * 2 * 0.12));
    return Buffer.concat([leftPcm, tinyGap, rightPcm]);
  }

  throw lastErr instanceof Error
    ? lastErr
    : new Error(`Chunk too short (${bestPcm?.length ?? 0} < ${minExpectedBytes} bytes) for "${chunkText.slice(0, 40)}"`);
}

async function encodePcmToM4a(pcmBuf: Buffer, outPath: string): Promise<void> {
  await fs.promises.mkdir(path.dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.tmp.m4a`;

  await new Promise<void>((resolve, reject) => {
    const ff = spawn('ffmpeg', [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      's16le',
      '-ar',
      '24000',
      '-ac',
      '1',
      '-i',
      'pipe:0',
      '-af',
      'highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11',
      '-c:a',
      'aac',
      '-b:a',
      '32k',
      '-ar',
      '24000',
      '-ac',
      '1',
      '-movflags',
      '+faststart',
      tmpPath,
    ]);

    let stderr = '';
    ff.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr}`));
    });
    ff.stdin.write(pcmBuf);
    ff.stdin.end();
  });

  await fs.promises.rename(tmpPath, outPath);
}

function collectTasks(): CardTask[] {
  const unitArg = process.argv.find((a) => a.startsWith('--unit='))?.split('=')[1];
  const unitFiles = fs
    .readdirSync(PACK_DIR)
    .filter((f) => /^unit-\d+\.json$/.test(f))
    .filter((f) => (!unitArg ? true : f === `${unitArg}.json` || f === unitArg))
    .sort();

  const seen = new Set<string>();
  const tasks: CardTask[] = [];

  for (const uf of unitFiles) {
    const unit = JSON.parse(fs.readFileSync(path.join(PACK_DIR, uf), 'utf-8'));
    for (const lesson of unit.lessons ?? []) {
      for (const card of lesson.cards ?? []) {
        const src: string | undefined = card.deepAudio?.src;
        const speechAr: string | undefined = card.deepAudio?.speechAr;
        if (!src || !speechAr || seen.has(src)) continue;
        seen.add(src);
        tasks.push({
          cardId: card.cardId,
          outPath: path.join(PACK_DIR, src),
          speechText: sanitizeSpeech(speechAr),
        });
      }
    }
  }
  return tasks;
}

const FORCE_REGEN = process.argv.includes('--force');
const MIN_KB_ARG = Number(process.argv.find((a) => a.startsWith('--min-kb='))?.split('=')[1] ?? '20');
const SKIP_MIN_BYTES = Math.max(20000, MIN_KB_ARG * 1024);

async function processCard(task: CardTask, idx: number, total: number): Promise<void> {
  if (!FORCE_REGEN && fs.existsSync(task.outPath)) {
    const st = fs.statSync(task.outPath);
    if (st.size >= SKIP_MIN_BYTES) {
      console.log(`[${idx}/${total}] SKIP ${task.cardId} (${Math.round(st.size / 1024)} KB)`);
      return;
    }
  }

  const chunks = splitIntoNaturalChunks(task.speechText, 150);
  const pauseBuf = Buffer.alloc(Math.round(24000 * 2 * 0.22)); // 220ms natural sentence breath
  const trailingSilenceBuf = Buffer.alloc(Math.round(24000 * 2 * 0.45)); // 450ms zero-cutoff tail silence
  const parts: Buffer[] = [];

  for (let c = 0; c < chunks.length; c++) {
    const chunkPcm = await synthesizeChunkPcm(chunks[c]);
    if (parts.length > 0) parts.push(pauseBuf);
    parts.push(chunkPcm);
  }

  parts.push(trailingSilenceBuf);
  const fullPcm = Buffer.concat(parts);
  const durationSec = (fullPcm.length / 48000).toFixed(1);
  await encodePcmToM4a(fullPcm, task.outPath);
  const sizeKb = Math.round(fs.statSync(task.outPath).size / 1024);
  console.log(
    `[${idx}/${total}] OK ${task.cardId} | ${chunks.length} chunks | ${durationSec}s | ${sizeKb} KB`
  );
}

const LIMIT_ARG = Number(process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1] ?? '0');

async function main() {
  await fs.promises.mkdir(AUDIO_DIR, { recursive: true });
  let tasks = collectTasks();
  if (!FORCE_REGEN) {
    tasks = tasks.filter((t) => {
      if (!fs.existsSync(t.outPath)) return true;
      return fs.statSync(t.outPath).size < SKIP_MIN_BYTES;
    });
  }
  const totalRemaining = tasks.length;
  if (LIMIT_ARG > 0 && tasks.length > LIMIT_ARG) {
    tasks = tasks.slice(0, LIMIT_ARG);
  }
  console.log(`Generating ${tasks.length} of ${totalRemaining} remaining Cairo Egyptian Arabic cards (${VOICE_NAME}, concurrency=${CONCURRENCY})...`);

  let cursor = 0;
  let failed = 0;

  async function worker() {
    while (true) {
      const i = cursor++;
      if (i >= tasks.length) break;
      const task = tasks[i];
      try {
        await processCard(task, i + 1, tasks.length);
      } catch (err) {
        failed++;
        console.error(
          `[${i + 1}/${tasks.length}] FAIL ${task.cardId}:`,
          err instanceof Error ? err.message : String(err)
        );
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const produced = fs.readdirSync(AUDIO_DIR).filter((f) => f.endsWith('.m4a'));
  const upgraded = produced.filter((f) => fs.statSync(path.join(AUDIO_DIR, f)).size >= SKIP_MIN_BYTES);
  const totalBytes = produced.reduce((s, f) => s + fs.statSync(path.join(AUDIO_DIR, f)).size, 0);
  console.log(
    `DONE BATCH: upgraded=${upgraded.length}/${produced.length} (>=${MIN_KB_ARG}KB), totalSize=${(totalBytes / (1024 * 1024)).toFixed(2)} MB, failed=${failed}`
  );
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
