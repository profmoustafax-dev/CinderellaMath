import { z } from 'zod';
import { routeAiJsonCall, type CoachMode } from './aiRouter.ts';

/**
 * Shared Framework-Agnostic AI Coach Handler (`coachHandler.ts` — v2.1)
 * Supports 3 requestKinds:
 * 1. `ask_tutor`: Contextual Ask Nora Q&A (with Hermetic Exam UI-Guide-Only Guard + Bilingual Bridging + speakableScriptAr)
 * 2. `daily_plan`: Personalized My Plan daily 3-mission roadmap (weak reviews + unstudied lessons + exam prep)
 * 3. Default (legacy): Full AI Coach diagnostics + 2-3 tailored MCQ drills
 *
 * Always strips PII and sends `studentAlias: "Cinderella"`.
 */

const ChoiceSchema = z.object({
  id: z.string().min(1).max(8),
  textEn: z.string().min(1).max(260),
  isCorrect: z.boolean(),
  misconceptionAr: z.string().max(320).optional(),
});

const DrillSchema = z
  .object({
    kcId: z.string().min(1).max(120),
    lessonId: z.string().min(1).max(80),
    promptArBefore: z.string().min(1).max(400),
    keyTermEn: z.string().min(1).max(120),
    keyTermArGloss: z.string().min(1).max(160),
    promptArAfter: z.string().max(400).optional(),
    choices: z.array(ChoiceSchema).length(4),
    spotlightHintAr: z.string().min(1).max(320),
    explanationAr: z.string().min(1).max(500),
  })
  .refine((d) => d.choices.filter((c) => c.isCorrect).length === 1, {
    message: 'Each drill must have exactly 1 correct choice',
  });

const CoachPlanSchema = z.object({
  headlineAr: z.string().min(2).max(220),
  adviceAr: z.string().min(5).max(900),
  roadmapAr: z.array(z.string().min(2).max(280)).min(1).max(4),
  recommendedAction: z.object({
    labelEn: z.string().min(2).max(80),
    route: z
      .string()
      .min(2)
      .max(120)
      .refine((r) => r.startsWith('#/'), { message: 'Route must be a local hash route starting with #/' }),
    reasonAr: z.string().min(2).max(260),
  }),
  generatedDrills: z.array(DrillSchema).min(2).max(3),
});

const AskTutorResponseSchema = z.object({
  replyAr: z.string().min(5).max(1600),
  speakableScriptAr: z.string().min(5).max(1800),
  englishTerms: z
    .array(
      z.object({
        termEn: z.string().min(1).max(80),
        meaningAr: z.string().min(1).max(120),
      })
    )
    .max(6)
    .default([]),
  isExamRefusal: z.boolean().default(false),
});

const DailyPlanMissionSchema = z.object({
  titleEn: z.string().min(2).max(80),
  titleAr: z.string().min(2).max(140),
  reasonAr: z.string().min(2).max(220),
  route: z
    .string()
    .min(2)
    .max(120)
    .refine((r) => r.startsWith('#/'), { message: 'Route must start with #/' }),
  kind: z.enum(['weak_review', 'new_lesson', 'exam_prep']),
  durationMin: z.number().int().min(3).max(30),
});

const DailyPlanResponseSchema = z.object({
  headlineAr: z.string().min(4).max(180),
  summaryAr: z.string().min(8).max(700),
  speakableSummaryAr: z.string().min(8).max(900),
  missions: z.array(DailyPlanMissionSchema).min(2).max(3),
});

function sanitizeTelemetryPii(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  return {
    studentAlias: 'Cinderella',
    masteryPct: typeof obj.masteryPct === 'number' ? obj.masteryPct : 0,
    masteredCount: typeof obj.masteredCount === 'number' ? obj.masteredCount : 0,
    totalKcs: typeof obj.totalKcs === 'number' ? obj.totalKcs : 0,
    completedLessons: typeof obj.completedLessons === 'number' ? obj.completedLessons : 0,
    totalLessons: typeof obj.totalLessons === 'number' ? obj.totalLessons : 0,
    diagnosticCompleted: Boolean(obj.diagnosticCompleted),
    pendingExamMistakes: typeof obj.pendingExamMistakes === 'number' ? obj.pendingExamMistakes : 0,
    lastExamPct: typeof obj.lastExamPct === 'number' ? obj.lastExamPct : null,
    lastExamTitleEn: typeof obj.lastExamTitleEn === 'string' ? obj.lastExamTitleEn.slice(0, 100) : null,
    weakestKc: obj.weakestKc && typeof obj.weakestKc === 'object' ? obj.weakestKc : null,
    dominantError: obj.dominantError && typeof obj.dominantError === 'object' ? obj.dominantError : null,
  };
}

function getSubjectInfo(subjectId: string): { name: string; domain: string } {
  const subjectLabelMap: Record<string, { name: string; domain: string }> = {
    'math-prep1': {
      name: 'First Term Mathematics (Ratio, Proportion, Sets, Integers, Rational Numbers, Algebra, Statistics, Geometry & Coordinates)',
      domain: 'Mathematics',
    },
    'science-prep1': { name: 'First Term Science', domain: 'Science' },
    'english-prep1': { name: 'First Term English', domain: 'English' },
    'arabic-prep1': { name: 'First Term Arabic', domain: 'Arabic' },
    'social-prep1': { name: 'First Term Social Studies', domain: 'Social Studies' },
    'ict-prep1': { name: 'First Term ICT', domain: 'ICT' },
    'islamic-prep1': { name: 'First Term Islamic Education', domain: 'Islamic Education' },
  };
  return (
    subjectLabelMap[subjectId] ?? {
      name: `First Term ${subjectId}`,
      domain: 'Mathematics',
    }
  );
}

export interface CoachHandlerResult {
  status: number;
  json: Record<string, unknown>;
}

async function handleAskTutor(
  payload: Record<string, unknown>,
  subjectId: string,
  subjectInfo: { name: string; domain: string }
): Promise<CoachHandlerResult> {
  const question = typeof payload.question === 'string' ? payload.question.trim().slice(0, 600) : '';
  if (!question) {
    return {
      status: 400,
      json: { code: 'INVALID_INPUT', error: 'Missing question for Ask Nora.' },
    };
  }

  const isOfficialExam = Boolean(payload.isOfficialExam);
  const currentRoute = String(payload.currentRoute || '#/').slice(0, 120);
  const activeLessonTitle =
    typeof payload.activeLessonTitle === 'string' ? payload.activeLessonTitle.slice(0, 140) : '';
  const activeCardTitle =
    typeof payload.activeCardTitle === 'string' ? payload.activeCardTitle.slice(0, 180) : '';
  const activeAudioScript =
    typeof payload.activeAudioScript === 'string' ? payload.activeAudioScript.slice(0, 700) : '';
  const visibleControls = Array.isArray(payload.visibleControls)
    ? payload.visibleControls.map((c) => String(c).slice(0, 60)).slice(0, 12)
    : [];

  const systemInstruction = isOfficialExam
    ? `You are Nora (نورا), Cinderella's warm Egyptian older sister. Cinderella is currently inside an OFFICIAL EXAM simulation (${subjectId}).

HERMETIC EXAM GUARD (NON-NEGOTIABLE):
1. Return ONLY a single valid raw JSON object (no markdown fences).
2. You are STRICTLY in "UI Guide Only" mode. NEVER solve, hint, confirm, or explain ANY math problem, formula, rule, or exam answer while the exam is running!
3. If Cinderella asks about a UI button, keypad, zooming a diagram, navigating questions, or submitting the exam, explain the UI control warmly in Cairo Egyptian Arabic (عامية مصرية قاهرية حنونة — ZERO MSA فصحى, ZERO "غلط") with isExamRefusal: false.
4. If she asks for ANY math help, formula, or answer to an exam question, warmly and cheerfully refuse in Cairo Egyptian Arabic (e.g., "إحنا دلوقتي جوه الامتحان الرسمي يا سندريلا، مقدرش أغششك أو أقولك قوانين عشان دي فرصتك تختبري نفسك بجد! خلّصي الامتحان ودوسي Submit وبعدها هشرحلك كل سؤال فاتك خطوة بخطوة") and set isExamRefusal: true.

REQUIRED JSON SHAPE:
{
  "replyAr": "warm Cairo Egyptian Arabic reply",
  "speakableScriptAr": "clean natural Cairo Egyptian Arabic script ready to read aloud",
  "englishTerms": [{ "termEn": "UI Button Name", "meaningAr": "وظيفته بالعربي" }],
  "isExamRefusal": true
}`
    : `You are Nora (نورا), a warm, super-clear Egyptian older sister from Cairo tutoring Cinderella (سندريلا), a 13-year-old girl in Prep 1 (Grade 7) Official Language Schools (رسمية لغات), Subject: ${subjectId} (${subjectInfo.name}, MOE 2026-2027).

CRITICAL RULES:
1. Return ONLY a single valid raw JSON object (no markdown fences).
2. Write ALL Arabic in warm, natural feminine Cairo Egyptian Arabic (عامية مصرية قاهرية حنونة وبسيطة: "بصي يا سندريلا، تعالي، خدي بالك، عشان، إزاي، قربتي") — NEVER stiff MSA (فصحى) and NEVER the harsh word "غلط".
3. MANDATORY EGYPTIAN LANGUAGE-SCHOOL BILINGUAL BRIDGING: Whenever you mention a mathematical concept in Arabic, IMMEDIATELY pair it with its exact Official Language School English exam term (e.g., "البسط — الـ Numerator — والمقام — الـ Denominator", "المقص — Cross Multiplication", "الزوايا المتكاملة — Supplementary Angles — مجموعهم 180°").
4. If Cinderella asks about UI buttons ("الزراير اللي قدامي بتعمل إيه؟"), explain the exact visible buttons on her current screen clearly.
5. Double-check EVERY single arithmetic number and sign before writing your reply. Give a concrete easy numeric example when helpful!
6. "speakableScriptAr" should be the exact warm voice script Nora will read aloud (smooth bilingual flow, expanding symbols like ÷ -> divided by, ° -> degrees).

REQUIRED JSON SHAPE:
{
  "replyAr": "clear warm Cairo Egyptian Arabic reply with English exam terms paired immediately",
  "speakableScriptAr": "smooth spoken Cairo Egyptian Arabic version ready for TTS",
  "englishTerms": [{ "termEn": "Cross Multiplication", "meaningAr": "طريقة المقص في التناسب" }],
  "isExamRefusal": false
}`;

  const userPrompt = `StudentAlias: "Cinderella"
Official Exam Mode: ${isOfficialExam}
Current Route: ${currentRoute}
Active Lesson: ${activeLessonTitle || 'None (Home / Hub)'}
Active Card: ${activeCardTitle || 'None'}
Active Card Context: ${activeAudioScript || 'None'}
Visible Screen Controls: ${JSON.stringify(visibleControls)}
Cinderella's Question: ${question}`;

  const routed = await routeAiJsonCall({
    mode: 'fast_nudge',
    systemInstruction,
    userPrompt,
    validate: (parsed) => AskTutorResponseSchema.safeParse(parsed).success,
  });

  if (!routed.ok) {
    return {
      status: 200,
      json: {
        fallback: true,
        code: 'ASK_TUTOR_LOCAL_FALLBACK',
        reason: routed.reason,
      },
    };
  }

  const validated = AskTutorResponseSchema.parse(routed.json);
  return {
    status: 200,
    json: {
      ...validated,
      _meta: { provider: routed.provider, model: routed.model, tier: routed.tier },
    },
  };
}

async function handleDailyPlan(
  payload: Record<string, unknown>,
  subjectId: string,
  subjectInfo: { name: string; domain: string }
): Promise<CoachHandlerResult> {
  const cleanTelemetry = sanitizeTelemetryPii(payload.telemetry);
  const recentMistakes = Array.isArray(payload.recentMistakes) ? payload.recentMistakes.slice(-6) : [];
  const availableLessons = Array.isArray(payload.availableLessons) ? payload.availableLessons.slice(0, 24) : [];
  const completedLessonIds = Array.isArray(payload.completedLessonIds)
    ? payload.completedLessonIds.map((x) => String(x).slice(0, 40)).slice(0, 30)
    : [];

  const systemInstruction = `You are Nora (نورا), Cinderella's warm Egyptian older sister creating today's smart 15-minute study plan ("My Plan") for Prep 1 Official Language School ${subjectInfo.domain} (${subjectId}, MOE 2026-2027).

CRITICAL RULES:
1. Return ONLY a single valid raw JSON object (no markdown fences).
2. Write ALL Arabic in warm feminine Cairo Egyptian Arabic (عامية مصرية قاهرية حنونة — ZERO MSA فصحى, ZERO "غلط"), pairing every Arabic math concept immediately with its exact English exam term (Bilingual Bridging).
3. Produce EXACTLY 3 prioritized, concrete 1-tap missions combining:
   - Priority 1: Weakest KC / pending exam mistakes ("weak_review") — e.g. "#/practice/exam-remediation" or "#/practice/<lessonId>" or "#/lesson/<unitId>/<lessonId>"
   - Priority 2: Next unstudied lesson from Available Lessons ("new_lesson") — using exact "#/lesson/<unitId>/<lessonId>"
   - Priority 3: Targeted practice or Official Unit/Final Exam readiness ("exam_prep") — using exact "#/exam/${subjectId}/${subjectId}-exam1" .. "exam4" or "final-a" or "#/practice/sprint"
4. Every mission route MUST start with "#/" and use ONLY real IDs from Available Lessons or valid app routes.

REQUIRED JSON SHAPE:
{
  "headlineAr": "short cheerful Cairo Arabic headline",
  "summaryAr": "2-3 warm Cairo Arabic sentences explaining today's 3-step plan with English exam terms",
  "speakableSummaryAr": "smooth spoken Cairo Arabic summary for Nora to read aloud",
  "missions": [
    {
      "titleEn": "Fix Weak Topic",
      "titleAr": "مراجعة سريعة على...",
      "reasonAr": "ليه المهمة دي مهمة النهاردة",
      "route": "#/lesson/u1/u1-l1",
      "kind": "weak_review",
      "durationMin": 6
    }
  ]
}`;

  const userPrompt = `Create today's 3-mission My Plan for studentAlias "Cinderella".
Subject ID: ${subjectId}
Telemetry: ${JSON.stringify(cleanTelemetry)}
Completed Lesson IDs: ${JSON.stringify(completedLessonIds)}
Recent Mistakes: ${JSON.stringify(recentMistakes)}
Available Lessons: ${JSON.stringify(availableLessons)}`;

  const routed = await routeAiJsonCall({
    mode: 'fast_nudge',
    systemInstruction,
    userPrompt,
    validate: (parsed) => DailyPlanResponseSchema.safeParse(parsed).success,
  });

  if (!routed.ok) {
    return {
      status: 200,
      json: {
        fallback: true,
        code: 'DAILY_PLAN_LOCAL_FALLBACK',
        reason: routed.reason,
      },
    };
  }

  const validated = DailyPlanResponseSchema.parse(routed.json);
  return {
    status: 200,
    json: {
      ...validated,
      _meta: { provider: routed.provider, model: routed.model, tier: routed.tier },
    },
  };
}

export async function handleCoachRequest(body: unknown): Promise<CoachHandlerResult> {
  try {
    const payload = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const subjectId =
      typeof payload.subjectId === 'string' && payload.subjectId.trim()
        ? payload.subjectId.trim().slice(0, 60)
        : 'math-prep1';
    const subjectInfo = getSubjectInfo(subjectId);

    // v2.1 Top-Bar Assistant Routes
    if (payload.requestKind === 'ask_tutor') {
      return await handleAskTutor(payload, subjectId, subjectInfo);
    }
    if (payload.requestKind === 'daily_plan') {
      return await handleDailyPlan(payload, subjectId, subjectInfo);
    }

    // Legacy / Deep AI Coach Diagnostics + Drill Generation
    if (!payload.telemetry) {
      return {
        status: 400,
        json: { code: 'INVALID_INPUT', error: 'Missing telemetry payload.' },
      };
    }

    const triggerReason = String(payload.triggerReason || 'on_demand').slice(0, 60);
    const currentRoute = String(payload.currentRoute || '#/').slice(0, 120);
    const mode: CoachMode =
      payload.mode === 'deep_diagnosis' || triggerReason === 'exam_complete'
        ? 'deep_diagnosis'
        : 'fast_nudge';

    const cleanTelemetry = sanitizeTelemetryPii(payload.telemetry);
    const recentMistakes = Array.isArray(payload.recentMistakes)
      ? payload.recentMistakes.slice(-6)
      : [];
    const availableLessons = Array.isArray(payload.availableLessons)
      ? payload.availableLessons.slice(0, 30)
      : [];

    const systemInstruction = `You are Nora (نورا), an affectionate, sharp Egyptian older sister tutoring Cinderella (سندريلا), a 13-year-old Egyptian girl in Prep 1 (Grade 7) Official Language Schools (رسمية لغات), Subject: ${subjectId} (${subjectInfo.name}, MOE 2026-2027).

CRITICAL RULES:
1. Return ONLY a single valid raw JSON object (no markdown fences, no commentary outside JSON).
2. All Arabic text (headlineAr, adviceAr, roadmapAr, reasonAr, promptArBefore, promptArAfter, misconceptionAr, spotlightHintAr, explanationAr) MUST be warm, natural feminine Cairo Egyptian Arabic (عامية مصرية قاهرية حنونة وبسيطة) addressed directly to Cinderella — NEVER stiff MSA (فصحى) and NEVER the word "غلط".
3. Mandatory Bilingual Bridging: pair every Arabic ${subjectInfo.domain} concept immediately with its exact verbatim Official Language School English term. Double-check every arithmetic calculation before finalizing.
4. Generate 2 to 3 brand-new, high-yield, accurate Prep 1 ${subjectInfo.domain} MCQ drills targeting her weakest KC or recent mistakes. Each drill MUST have EXACTLY 4 choices (id: "a", "b", "c", "d") with EXACTLY ONE choice having isCorrect: true.
5. Keep recommendedAction.route strictly valid starting with "#/" using exact IDs from Available Lessons (e.g. "#/lesson/u1/u1-l1", "#/practice/u1-l1", "#/practice/exam-remediation", "#/exam/${subjectId}/${subjectId}-exam1", "#/diagnostic").

REQUIRED JSON SHAPE:
{
  "headlineAr": "string (<= 12 words in Cairo Egyptian Arabic)",
  "adviceAr": "string (2-3 warm Cairo Egyptian Arabic sentences)",
  "roadmapAr": ["step 1", "step 2", "step 3"],
  "recommendedAction": {
    "labelEn": "Short English CTA (2-5 words)",
    "route": "#/...",
    "reasonAr": "1 short Cairo Egyptian Arabic sentence"
  },
  "generatedDrills": [
    {
      "kcId": "string",
      "lessonId": "u1-l1",
      "promptArBefore": "warm Cairo Egyptian Arabic lead-in",
      "keyTermEn": "Official English ${subjectInfo.domain} Term",
      "keyTermArGloss": "short Arabic meaning",
      "promptArAfter": "optional Cairo Arabic ending",
      "choices": [
        { "id": "a", "textEn": "Option A", "isCorrect": true },
        { "id": "b", "textEn": "Option B", "isCorrect": false, "misconceptionAr": "short Egyptian hint" },
        { "id": "c", "textEn": "Option C", "isCorrect": false, "misconceptionAr": "short Egyptian hint" },
        { "id": "d", "textEn": "Option D", "isCorrect": false, "misconceptionAr": "short Egyptian hint" }
      ],
      "spotlightHintAr": "short helpful Cairo Egyptian Arabic hint",
      "explanationAr": "clear warm Cairo Egyptian Arabic explanation"
    }
  ]
}`;

    const userPrompt = `Analyze studentAlias "Cinderella" live telemetry (${mode} mode) and output ONLY the JSON object matching the required shape.
Subject ID: ${subjectId}
Mode: ${mode}
Trigger Reason: ${triggerReason}
Current Route: ${currentRoute}
Telemetry: ${JSON.stringify(cleanTelemetry)}
Recent Mistakes: ${JSON.stringify(recentMistakes)}
Available Lessons: ${JSON.stringify(availableLessons)}`;

    const routed = await routeAiJsonCall({
      mode,
      systemInstruction,
      userPrompt,
      validate: (parsed) => CoachPlanSchema.safeParse(parsed).success,
    });

    if (!routed.ok) {
      return {
        status: 200,
        json: {
          fallback: true,
          code: 'LOCAL_ADAPTIVE_FALLBACK',
          reason: routed.reason,
        },
      };
    }

    const validated = CoachPlanSchema.parse(routed.json);
    return {
      status: 200,
      json: {
        ...validated,
        _meta: {
          provider: routed.provider,
          model: routed.model,
          tier: routed.tier,
          mode,
        },
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI Coach generation failed';
    console.warn('[/api/coach] Error:', message);
    return {
      status: 200,
      json: {
        fallback: true,
        code: 'LOCAL_ADAPTIVE_FALLBACK',
        reason: message,
      },
    };
  }
}
