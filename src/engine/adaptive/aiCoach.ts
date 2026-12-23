import type {
  ErrorCode,
  KcNodeDef,
  LearnerSnapshot,
  PracticeItem,
  RichSpan,
  SubjectPackManifest,
} from '../types';
import { apiHeaders, apiUrl } from '../../lib/apiConfig';

export type AICoachMode = 'fast_nudge' | 'deep_diagnosis';

export type AICoachTriggerReason =
  | 'on_demand'
  | 'two_consecutive_errors'
  | 'practice_penultimate'
  | 'lesson_complete'
  | 'exam_complete';

export interface RecentMistakeRecord {
  itemId: string;
  kcId: string;
  lessonId: string;
  errorCode: ErrorCode;
  ts: number;
}

export interface AICoachTelemetry {
  masteryPct: number;
  masteredCount: number;
  totalKcs: number;
  completedLessons: number;
  totalLessons: number;
  diagnosticCompleted: boolean;
  pendingExamMistakes: number;
  lastExamPct: number | null;
  lastExamTitleEn: string | null;
  weakestKc: {
    kcId: string;
    titleEn: string;
    titleAr: string;
    lessonId?: string;
    gate: string;
    theta: number;
  } | null;
  dominantError: {
    code: ErrorCode;
    count: number;
  } | null;
}

export interface AICoachPlan {
  source: 'gemini-live' | 'local-adaptive';
  triggerReason: AICoachTriggerReason;
  generatedAt: number;
  headlineAr: string;
  adviceAr: string;
  recommendedAction: {
    labelEn: string;
    route: string;
    reasonAr: string;
  };
  roadmapAr: string[];
  generatedDrills: PracticeItem[];
  telemetry: AICoachTelemetry;
}

const ERROR_COACH_EXPLAIN_AR: Record<ErrorCode, string> = {
  TERM: 'لاحظت إن أكتر نقطة بتضيع درجات هي نسيان المصطلح الإنجليزي الدقيق أو حرف فيه. دوسي على المصطلحات الزرقا واسمعي نطقها وكرّريها بصوت عالي.',
  CONCEPT: 'أكتر حاجة محتاجة تتثبّت هي الفكرة الرياضية نفسها قبل الحل. لو دخلنا الشرح مع الرسم خطوة بخطوة دقيقة واحدة، المسألة هتبقى سهلة جداً.',
  PREREQ: 'في مهارة أساسية قديمة (زي الكسور أو الإشارات) محتاجة مراجعة سريعة عشان الدرس الجديد يركب عليها بسهولة.',
  PROC: 'الخطوات محتاجة تمشي بالترتيب الثابت (المعطيات ← القانون ← التعويض ← الحل ← التأكد) من غير استعجال.',
  CALC: 'الفكرة عندك ممتازة! بس الحسابات أو الإشارات السالبة محتاجة مراجعة سريعة قبل ما تدوسي Check Answer.',
  LANG_READ: 'خلي بالك من كلمة واحدة في رأس السؤال زي except أو cannot أو from — قراءة السؤال بهدوء هتزود درجتك فوراً.',
  REPRESENTATION: 'الأسئلة اللي فيها رسومات وأشكال أو Venn Diagram محتاجة نبص على الأرقام على الرسم الأول — تقدري تعملي Zoom على أي رسم.',
  INCOMPLETE: 'إجابتك صح في بدايتها، بس في الامتحان الرسمي لازم نكتب أبسط صورة أو الخطوة الأخيرة كاملة عشان ناخد الدرجة النهائية.',
  IMPULSIVE_SLIP: 'إنتي عارفة الإجابة يا سندريلا، بس السرعة بتخلّي في غلطة بسيطة. خدي نفس ٣ ثواني قبل الاختيار.',
  AMBIGUOUS: 'تعالي نحل سؤالين متدرجين على النقطة دي عشان نثبّتها بنسبة ١٠٠٪.',
};

export function collectCoachTelemetry(
  snapshot: LearnerSnapshot,
  kcGraph: Record<string, KcNodeDef>,
  manifest: SubjectPackManifest | null
): AICoachTelemetry {
  const prepKcs = Object.values(kcGraph).filter((k) => k.level === 'prep1');
  const totalKcs = prepKcs.length;

  let masteredCount = 0;
  let weakest: AICoachTelemetry['weakestKc'] = null;
  let weakestScore = Infinity;

  const errorCounts: Partial<Record<ErrorCode, number>> = {};

  for (const kc of prepKcs) {
    const st = snapshot.kcStates[kc.kcId];
    const gate = st?.gate ?? 'UNSEEN';
    if (gate === 'EXCELLENCE_MASTERED' || gate === 'PROCEED') {
      masteredCount += 1;
    }

    if (st?.errorHist) {
      for (const [code, cnt] of Object.entries(st.errorHist)) {
        const c = code as ErrorCode;
        errorCounts[c] = (errorCounts[c] ?? 0) + (cnt ?? 0);
      }
    }

    // Prioritize GAP > LEARNING > UNSEEN with lowest theta
    const gateWeight =
      gate === 'GAP' ? 0 : gate === 'LEARNING' ? 1 : gate === 'UNSEEN' ? 2 : 3;
    const score = gateWeight * 10 + (st?.theta ?? 0);
    if (gateWeight < 3 && score < weakestScore) {
      weakestScore = score;
      weakest = {
        kcId: kc.kcId,
        titleEn: kc.titleEn,
        titleAr: kc.titleAr,
        lessonId: kc.lessonId,
        gate,
        theta: st?.theta ?? 0,
      };
    }
  }

  let dominantError: AICoachTelemetry['dominantError'] = null;
  for (const [code, count] of Object.entries(errorCounts)) {
    if (count && (!dominantError || count > dominantError.count)) {
      dominantError = { code: code as ErrorCode, count };
    }
  }

  const allLessons = manifest?.units.flatMap((u) => u.lessons) ?? [];
  const totalLessons = allLessons.length;
  const completedLessons = snapshot.completedLessonIds.length;

  const lastExam = snapshot.examHistory[snapshot.examHistory.length - 1] ?? null;
  const lastExamMeta = lastExam
    ? manifest?.exams.find((e) => e.examId === lastExam.examId)
    : null;

  return {
    masteryPct: totalKcs > 0 ? Math.round((masteredCount / totalKcs) * 100) : 0,
    masteredCount,
    totalKcs,
    completedLessons,
    totalLessons,
    diagnosticCompleted: snapshot.diagnosticCompleted,
    pendingExamMistakes: snapshot.examRemediationQueue.length,
    lastExamPct: lastExam ? Math.round((lastExam.score / Math.max(1, lastExam.totalMarks)) * 100) : null,
    lastExamTitleEn: lastExamMeta?.titleEn ?? null,
    weakestKc: weakest,
    dominantError,
  };
}

export function buildLocalExcellencePlan(
  telemetry: AICoachTelemetry,
  triggerReason: AICoachTriggerReason = 'on_demand'
): AICoachPlan {
  const {
    masteryPct,
    diagnosticCompleted,
    pendingExamMistakes,
    weakestKc,
    dominantError,
    lastExamPct,
  } = telemetry;

  if (pendingExamMistakes > 0) {
    return {
      source: 'local-adaptive',
      triggerReason,
      generatedAt: Date.now(),
      headlineAr: 'أقصر طريق لدرجة الامتياز دلوقتي: نصلّح غلطات آخر امتحان!',
      adviceAr:
        `عندك ${pendingExamMistakes} أسئلة من الامتحان الرسمي لسه محتاجين نثبّتهم. ` +
        (dominantError ? ERROR_COACH_EXPLAIN_AR[dominantError.code] : 'لو صلّحناهم دلوقتي درجتك هتطلع فوراً.'),
      recommendedAction: {
        labelEn: `Fix ${pendingExamMistakes} Exam Mistakes`,
        route: '#/practice/exam-remediation',
        reasonAr: 'ندخل على غلطات الامتحان سؤال بسؤال ونقفلهم ١٠٠٪.',
      },
      roadmapAr: [
        `١) صلّحي الـ ${pendingExamMistakes} أسئلة اللي فاتوا في الامتحان الرسمي دلوقتي.`,
        weakestKc
          ? `٢) بعدها راجعي نقطة ${weakestKc.titleEn} في الشرح والرسومات التوضيحية.`
          : '٢) اعملي تدريب سريع على أهم قواعد ومصطلحات المنهج.',
        '٣) امتحني امتحان رسمي بالإنجليزي عشان تتأكدي إن درجتك فوق ٩٠٪.',
      ],
      generatedDrills: [],
      telemetry,
    };
  }

  if (!diagnosticCompleted) {
    return {
      source: 'local-adaptive',
      triggerReason,
      generatedAt: Date.now(),
      headlineAr: 'تعالي نرسم خريطتك الأول في ٥ دقايق!',
      adviceAr:
        'لسه ما عملناش خريطة مستواكي في الرياضيات. لما نعملها، هعرف بالظبط إيه الدروس اللي شاطرة فيها وإيه النقط اللي محتاجة تظبيط من غير ما نضيع وقتك.',
      recommendedAction: {
        labelEn: 'Start My Map',
        route: '#/diagnostic',
        reasonAr: '٨ أسئلة خفيفة من غير درجات — بتحدّد لك أسرع خطة للتفوق.',
      },
      roadmapAr: [
        '١) خلّصي My Map دلوقتي (دوسة واحدة على I Don’t Know لو نقطة مش فاكراها).',
        '٢) ابدئي بأول درس في Unit 1 واسمعي شرح نورا مع الرسومات.',
        '٣) حلّي التدريب الذكي وبعده ادخلي Exam U1 بالإنجليزي.',
      ],
      generatedDrills: [],
      telemetry,
    };
  }

  if (weakestKc && weakestKc.lessonId) {
    const isGap = weakestKc.gate === 'GAP';
    const nextRoute = isGap
      ? `#/lesson/${weakestKc.lessonId}`
      : `#/practice/${weakestKc.lessonId}`;

    return {
      source: 'local-adaptive',
      triggerReason,
      generatedAt: Date.now(),
      headlineAr: isGap
        ? `نقطة ${weakestKc.titleEn} محتاجة نظرة سريعة في الشرح`
        : `جاهزة نثبّت ${weakestKc.titleEn} بالتدريب؟`,
      adviceAr:
        `نسبة إتقانك الكلية دلوقتي ${masteryPct}٪. ` +
        (dominantError
          ? ERROR_COACH_EXPLAIN_AR[dominantError.code]
          : `أهم خطوة هترفع مستواكي دلوقتي هي تثبيت درس ${weakestKc.titleEn}.`),
      recommendedAction: {
        labelEn: isGap ? 'Open Weakest Lesson' : 'Practice Weakest Topic',
        route: nextRoute,
        reasonAr: isGap
          ? `هنفتح درس ${weakestKc.titleEn} بالرسومات والخطوات وشرح نورا.`
          : `هنحل تدريب ذكي مركز على ${weakestKc.titleEn} عشان نوصله للامتياز.`,
      },
      roadmapAr: [
        isGap
          ? `١) راجعي بطاقات ${weakestKc.titleEn} واسمعي شرح نورا الصوتي.`
          : `١) خلّصي جولة تدريب واحدة على ${weakestKc.titleEn}.`,
        '٢) اضغطي على المصطلحات الإنجليزية الزرقا عشان تفتكري الإملاء والنطق في الامتحان.',
        lastExamPct !== null && lastExamPct >= 90
          ? '٣) جربي Term Final Exam عشان تحافظي على مستواكي الممتاز!'
          : '٣) اختبري نفسك في Official Exam عشان تشوفي درجتك الجديدة.',
      ],
      generatedDrills: [],
      telemetry,
    };
  }

  return {
    source: 'local-adaptive',
    triggerReason,
    generatedAt: Date.now(),
    headlineAr: 'ممتازة يا سندريلا! إنتي جاهزة لتحدّي الامتحان الشامل!',
    adviceAr:
      `نسبة إتقانك وصلت ${masteryPct}٪ وده مستوى متفوق جداً. دلوقتي أحسن خطوة إنك تحلي Term Final Exam بالكامل بالإنجليزي زي ورقة امتحان آخر الترم بالظبط.`,
    recommendedAction: {
      labelEn: 'Take Unit 1 Official Exam',
      route: '#/exam/math-prep1/math-prep1-exam1',
      reasonAr: 'محاكاة كاملة لامتحان الوحدة الرسمية باللغة الإنجليزية.',
    },
    roadmapAr: [
      '١) ادخلي Term Final Exam وجاوبي بهدوء وبخطوات منظمة.',
      '٢) لو فاتك أي سؤال، دوسي Fix Exam Mistakes عشان نقفله للأبد.',
      '٣) استخدمي AI Coach بعد كل امتحان عشان يجهّزلك أسئلة مراجعة مخصوصة.',
    ],
    generatedDrills: [],
    telemetry,
  };
}

interface RawGeminiDrill {
  kcId?: string;
  lessonId?: string;
  promptArBefore?: string;
  keyTermEn?: string;
  keyTermArGloss?: string;
  promptArAfter?: string;
  choices?: Array<{
    id?: string;
    textEn?: string;
    isCorrect?: boolean;
    misconceptionAr?: string;
  }>;
  spotlightHintAr?: string;
  explanationAr?: string;
}

function normalizeGeminiDrills(
  rawDrills: RawGeminiDrill[] | undefined,
  fallbackKcId: string,
  fallbackLessonId: string
): PracticeItem[] {
  if (!Array.isArray(rawDrills)) return [];
  const valid: PracticeItem[] = [];
  const stamp = Date.now();

  for (let i = 0; i < rawDrills.length && valid.length < 3; i++) {
    const d = rawDrills[i];
    if (!d || !Array.isArray(d.choices) || d.choices.length < 3) continue;
    const correctCount = d.choices.filter((c) => Boolean(c.isCorrect)).length;
    if (correctCount !== 1) continue;

    const kcId = (d.kcId || fallbackKcId).trim();
    const lessonId = (d.lessonId || fallbackLessonId).trim();
    const termEn = (d.keyTermEn || '').trim();
    const termGloss = (d.keyTermArGloss || termEn).trim();

    const promptSpans: RichSpan[] = [];
    if (d.promptArBefore?.trim()) {
      promptSpans.push({ t: 'ar', v: `${d.promptArBefore.trim()} ` });
    }
    if (termEn) {
      promptSpans.push({
        t: 'en',
        v: termEn,
        arGloss: termGloss,
        termKcId: `term.${termEn.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      });
    }
    if (d.promptArAfter?.trim()) {
      promptSpans.push({ t: 'ar', v: ` ${d.promptArAfter.trim()}` });
    }
    if (promptSpans.length === 0) continue;

    const correctChoice = d.choices.find((c) => c.isCorrect);
    const normalizedChoices = d.choices.slice(0, 4).map((c, cIdx) => ({
      id: c.id || ['a', 'b', 'c', 'd'][cIdx] || String(cIdx),
      label: [{ t: 'en_text' as const, v: String(c.textEn || '').trim() }],
      isCorrect: Boolean(c.isCorrect),
      errorCode: c.isCorrect ? undefined : ('CONCEPT' as ErrorCode),
      misconceptionAr: c.misconceptionAr?.trim() || undefined,
    }));

    if (normalizedChoices.some((c) => !c.label[0].v)) continue;

    valid.push({
      itemId: `ai-drill-${stamp}-${i}`,
      lessonId,
      kcId,
      format: 'mcq',
      difficulty: 0.15,
      sourcePage: 1,
      isTransfer: true,
      prompt: promptSpans,
      choices: normalizedChoices,
      interventionCardIds: [],
      spotlightHintAr: d.spotlightHintAr?.trim() || 'ركّزي في المصطلح الإنجليزي الأساسي في السؤال.',
      workedSolutionAr: [
        { t: 'en_text', v: String(correctChoice?.textEn || '') },
      ],
      explanationAr: d.explanationAr?.trim() || 'ممتازة! دي الإجابة الصحيحة.',
    });
  }

  return valid;
}

export async function requestAICoachPlan(params: {
  snapshot: LearnerSnapshot;
  kcGraph: Record<string, KcNodeDef>;
  manifest: SubjectPackManifest | null;
  currentRoute: string;
  triggerReason: AICoachTriggerReason;
  recentMistakes: RecentMistakeRecord[];
  mode?: AICoachMode;
}): Promise<AICoachPlan> {
  const telemetry = collectCoachTelemetry(params.snapshot, params.kcGraph, params.manifest);
  const localPlan = buildLocalExcellencePlan(telemetry, params.triggerReason);

  if (!navigator.onLine) {
    return localPlan;
  }

  const availableLessons =
    params.manifest?.units.flatMap((u) =>
      u.lessons.map((l) => ({
        lessonId: l.lessonId,
        unitId: u.unitId,
        titleEn: l.officialTitleVerbatim,
      }))
    ) ?? [];

  const resolvedMode: AICoachMode =
    params.mode ?? (params.triggerReason === 'exam_complete' ? 'deep_diagnosis' : 'fast_nudge');

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(apiUrl('/api/coach'), {
      method: 'POST',
      headers: apiHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        subjectId: params.manifest?.subjectId ?? 'math-prep1',
        mode: resolvedMode,
        telemetry,
        currentRoute: params.currentRoute,
        triggerReason: params.triggerReason,
        recentMistakes: params.recentMistakes.slice(-6),
        availableLessons,
      }),
    });
    window.clearTimeout(timer);

    if (!res.ok) return localPlan;

    const data = (await res.json()) as Partial<{
      fallback: boolean;
      headlineAr: string;
      adviceAr: string;
      roadmapAr: string[];
      recommendedAction: { labelEn: string; route: string; reasonAr: string };
      generatedDrills: RawGeminiDrill[];
    }>;

    if (data.fallback) return localPlan;

    if (
      typeof data.headlineAr === 'string' &&
      typeof data.adviceAr === 'string' &&
      Array.isArray(data.roadmapAr) &&
      data.roadmapAr.length > 0
    ) {
      let safeRoute =
        data.recommendedAction?.route && data.recommendedAction.route.startsWith('#/')
          ? data.recommendedAction.route
          : localPlan.recommendedAction.route;

      // Normalize shorthand #/lesson/:lessonId -> #/lesson/:unitId/:lessonId
      const lessonShortMatch = safeRoute.match(/^#\/lesson\/([^/]+)$/);
      if (lessonShortMatch) {
        const matched = availableLessons.find((l) => l.lessonId === lessonShortMatch[1]);
        if (matched) {
          safeRoute = `#/lesson/${matched.unitId}/${matched.lessonId}`;
        }
      }

      const fallbackKcId = telemetry.weakestKc?.kcId || 'u1.l1.proportion_concept';
      const fallbackLessonId = telemetry.weakestKc?.lessonId || 'u1-l1';
      const generatedDrills = normalizeGeminiDrills(
        data.generatedDrills,
        fallbackKcId,
        fallbackLessonId
      );

      return {
        source: 'gemini-live',
        triggerReason: params.triggerReason,
        generatedAt: Date.now(),
        headlineAr: data.headlineAr,
        adviceAr: data.adviceAr,
        recommendedAction: {
          labelEn: data.recommendedAction?.labelEn || localPlan.recommendedAction.labelEn,
          route: safeRoute,
          reasonAr: data.recommendedAction?.reasonAr || localPlan.recommendedAction.reasonAr,
        },
        roadmapAr: data.roadmapAr.slice(0, 4),
        generatedDrills,
        telemetry,
      };
    }
  } catch {
    window.clearTimeout(timer);
  }

  return localPlan;
}

/* ============================================================================
 * v2.1 PINNED TOP-BAR AI ASSISTANTS: Ask Nora (ask_tutor) & My Plan (daily_plan)
 * ============================================================================ */

export interface AskNoraReply {
  source: 'gemini-live' | 'local-fallback';
  replyAr: string;
  speakableScriptAr: string;
  englishTerms: Array<{ termEn: string; meaningAr: string }>;
  isExamRefusal: boolean;
}

export interface DailyPlanMission {
  titleEn: string;
  titleAr: string;
  reasonAr: string;
  route: string;
  kind: 'weak_review' | 'new_lesson' | 'exam_prep';
  durationMin: number;
}

export interface DailyStudyPlan {
  source: 'gemini-live' | 'local-adaptive';
  generatedAt: number;
  headlineAr: string;
  summaryAr: string;
  speakableSummaryAr: string;
  missions: DailyPlanMission[];
}

export function buildLocalAskNoraReply(params: {
  question: string;
  isOfficialExam: boolean;
  activeLessonTitle?: string;
}): AskNoraReply {
  const q = params.question.toLowerCase();

  if (params.isOfficialExam) {
    const isUiQuestion =
      q.includes('زراير') ||
      q.includes('زرار') ||
      q.includes('كيبورد') ||
      q.includes('submit') ||
      q.includes('zoom') ||
      q.includes('button') ||
      q.includes('تنقل') ||
      q.includes('next') ||
      q.includes('ازاي اكتب') ||
      q.includes('إزاي أكتب');

    if (isUiQuestion) {
      const txt =
        'في شاشة الامتحان الرسمي يا سندريلا: زرار Next و Previous تحت بيقلّبوا بين الأسئلة، زرار Zoom فوق يمين أي رسم بيكبّره على الشاشة كلها، ولو في سؤال كتابة بتلاقي Math Keypad فيها الكسور والرموز الجاهزة. ولما تخلّصي كل الأسئلة دوسي Submit Exam عشان تشوفي درجتك وتصلّحي أي سؤال فاتك!';
      return {
        source: 'local-fallback',
        replyAr: txt,
        speakableScriptAr: txt,
        englishTerms: [
          { termEn: 'Submit Exam', meaningAr: 'تسليم الامتحان وحساب الدرجة' },
          { termEn: 'Zoom', meaningAr: 'تكبير الرسم الهندسي أو الجدول' },
        ],
        isExamRefusal: false,
      };
    }

    const refusal =
      'إحنا دلوقتي جوه الامتحان الرسمي يا سندريلا (Official Exam Mode — UI Guide Only)، فمقدرش أقولك قوانين أو تلميحات للحل عشان دي فرصتك تختبري مستواكي الحقيقي! خلّصي الامتحان ودوسي Submit Exam وبعدها هقعد معاكي نشرح كل سؤال فاتك خطوة بخطوة.';
    return {
      source: 'local-fallback',
      replyAr: refusal,
      speakableScriptAr: refusal,
      englishTerms: [{ termEn: 'Official Exam Mode', meaningAr: 'وضع الامتحان الرسمي بدون تلميحات' }],
      isExamRefusal: true,
    };
  }

  if (q.includes('زراير') || q.includes('زرار') || q.includes('قدامي')) {
    const uiTxt =
      'بصي يا سندريلا، الزراير اللي قدامك بسيطة جداً: زرار Listen بيسمّعك شرحي المفصّل بالعامية المصرية وتقدري تتحكمي في السرعة (1.15× سريعة ومريحة)، زرار Another Way بيفتحلك السبورة الملونة — Exam Whiteboard — بالألوان الأربعة + طريقتين شرح تانيين أوفلاين، وزرار Next Card بينقلك للكارت اللي بعده على طول!';
    return {
      source: 'local-fallback',
      replyAr: uiTxt,
      speakableScriptAr: uiTxt,
      englishTerms: [
        { termEn: 'Listen', meaningAr: 'سماع شرح نورا الصوتي' },
        { termEn: 'Another Way', meaningAr: 'السبورة الملونة وطرق شرح تانية' },
        { termEn: 'Next Card', meaningAr: 'الانتقال للكارت التالي' },
      ],
      isExamRefusal: false,
    };
  }

  const lessonLabel = params.activeLessonTitle || 'الدرس ده';
  const fallback =
    `بصي يا سندريلا في ${lessonLabel}: افتحي زرار Another Way تحت عشان تشوفي السبورة الملونة (Exam Whiteboard) اللي مقسّمة الفكرة لـ ٤ ألوان: الأزرق للخطوات (Move)، الأخضر للقاعدة الثابتة (Rule)، الكهرماني للتنبيهات (Watch)، والأحمر لفخاخ الامتحان (Exam Trap)! ودوسي Listen to Whiteboard عشان أمشي معاكي على كل صندوق خطوة بخطوة.`;
  return {
    source: 'local-fallback',
    replyAr: fallback,
    speakableScriptAr: fallback,
    englishTerms: [
      { termEn: 'Exam Whiteboard', meaningAr: 'السبورة الملونة للدرس' },
      { termEn: 'Exam Trap', meaningAr: 'فخ الامتحان اللي لازم نحذر منه' },
    ],
    isExamRefusal: false,
  };
}

export async function askNoraTutor(params: {
  subjectId: string;
  question: string;
  currentRoute: string;
  activeLessonId?: string;
  activeLessonTitle?: string;
  activeCardTitle?: string;
  activeAudioScript?: string;
  visibleControls?: string[];
  isOfficialExam: boolean;
  telemetry: AICoachTelemetry;
}): Promise<AskNoraReply> {
  const localFallback = buildLocalAskNoraReply({
    question: params.question,
    isOfficialExam: params.isOfficialExam,
    activeLessonTitle: params.activeLessonTitle,
  });

  if (!navigator.onLine) return localFallback;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(apiUrl('/api/coach'), {
      method: 'POST',
      headers: apiHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        requestKind: 'ask_tutor',
        subjectId: params.subjectId,
        question: params.question,
        currentRoute: params.currentRoute,
        activeLessonId: params.activeLessonId,
        activeLessonTitle: params.activeLessonTitle,
        activeCardTitle: params.activeCardTitle,
        activeAudioScript: params.activeAudioScript,
        visibleControls: params.visibleControls ?? [],
        isOfficialExam: params.isOfficialExam,
        telemetry: params.telemetry,
      }),
    });
    window.clearTimeout(timer);
    if (!res.ok) return localFallback;

    const data = (await res.json()) as Partial<AskNoraReply & { fallback?: boolean }>;
    if (data.fallback || !data.replyAr) return localFallback;

    return {
      source: 'gemini-live',
      replyAr: data.replyAr,
      speakableScriptAr: data.speakableScriptAr || data.replyAr,
      englishTerms: Array.isArray(data.englishTerms) ? data.englishTerms.slice(0, 6) : [],
      isExamRefusal: Boolean(data.isExamRefusal),
    };
  } catch {
    window.clearTimeout(timer);
    return localFallback;
  }
}

export function buildLocalDailyPlan(
  telemetry: AICoachTelemetry,
  manifest: SubjectPackManifest | null,
  snapshot: LearnerSnapshot
): DailyStudyPlan {
  const allLessons =
    manifest?.units.flatMap((u) =>
      u.lessons.map((l) => ({
        unitId: u.unitId,
        lessonId: l.lessonId,
        titleEn: l.officialTitleVerbatim,
      }))
    ) ?? [];

  const nextUnstudied =
    allLessons.find((l) => !snapshot.completedLessonIds.includes(l.lessonId)) ?? allLessons[0];

  const missions: DailyPlanMission[] = [];

  // Mission 1: Weakest area or exam mistakes
  if (telemetry.pendingExamMistakes > 0) {
    missions.push({
      titleEn: `Fix ${telemetry.pendingExamMistakes} Exam Mistakes`,
      titleAr: `صلّحي ${telemetry.pendingExamMistakes} أسئلة من آخر امتحان`,
      reasonAr: 'دي أسرع حاجة هترفع درجتك فوق ٩٠٪ فوراً.',
      route: '#/practice/exam-remediation',
      kind: 'weak_review',
      durationMin: 6,
    });
  } else if (telemetry.weakestKc && telemetry.weakestKc.lessonId) {
    const owner = allLessons.find((l) => l.lessonId === telemetry.weakestKc?.lessonId);
    missions.push({
      titleEn: `Review ${telemetry.weakestKc.titleEn}`,
      titleAr: `تثبيت نقطة ${telemetry.weakestKc.titleAr}`,
      reasonAr: 'مراجعة سريعة بالسبورة الملونة وتدريب مركّز على أضعف نقطة.',
      route: owner ? `#/practice/${owner.lessonId}` : '#/practice/sprint',
      kind: 'weak_review',
      durationMin: 6,
    });
  } else if (!telemetry.diagnosticCompleted) {
    missions.push({
      titleEn: 'Start My Map',
      titleAr: 'ارسمي خريطة مستواكي في ٥ دقايق',
      reasonAr: 'عشان أعرف الدروس اللي شاطرة فيها واللي محتاجة تظبيط.',
      route: '#/diagnostic',
      kind: 'weak_review',
      durationMin: 5,
    });
  }

  // Mission 2: Next unstudied lesson
  if (nextUnstudied) {
    missions.push({
      titleEn: `Study: ${nextUnstudied.titleEn}`,
      titleAr: `كمّلي درس ${nextUnstudied.titleEn}`,
      reasonAr: 'افتحي الشرح واسمعي صوت نورا + السبورة الملونة في Another Way.',
      route: `#/lesson/${nextUnstudied.unitId}/${nextUnstudied.lessonId}`,
      kind: 'new_lesson',
      durationMin: 8,
    });
  }

  // Mission 3: Official Exam or Quick Practice Sprint
  const examId =
    telemetry.completedLessons >= 12
      ? 'math-prep1-final-a'
      : telemetry.completedLessons >= 7
        ? 'math-prep1-exam3'
        : telemetry.completedLessons >= 5
          ? 'math-prep1-exam2'
          : 'math-prep1-exam1';

  missions.push({
    titleEn: examId.includes('final') ? 'Take Term 1 Final Model A' : 'Take Official Unit Exam',
    titleAr: examId.includes('final') ? 'جرّبي الامتحان النهائي الشامل Model A' : 'اختبري نفسك في امتحان وحدة رسمي',
    reasonAr: 'محاكاة حقيقية بالإنجليزي عشان تتعودي على شكل ورقة الامتحان.',
    route: `#/exam/math-prep1/${examId}`,
    kind: 'exam_prep',
    durationMin: 10,
  });

  const summaryAr =
    `أهلاً يا سندريلا! إنتي خلّصتي ${telemetry.completedLessons} من ${telemetry.totalLessons} درس ونسبة الإتقان — Mastery — دلوقتي ${telemetry.masteryPct}٪. ` +
    `جهّزتلك ٣ مهام خفيفة النهاردة تجمع بين مراجعة النقط الضعيفة ودرس جديد وتحدّي امتحان رسمي عشان نعدّي الـ ٩٠٪ مرتاحين!`;

  return {
    source: 'local-adaptive',
    generatedAt: Date.now(),
    headlineAr: 'خطتك الذكية للنهاردة — ٣ خطوات للتفوق!',
    summaryAr,
    speakableSummaryAr: summaryAr,
    missions: missions.slice(0, 3),
  };
}

export async function requestDailyPlan(params: {
  snapshot: LearnerSnapshot;
  kcGraph: Record<string, KcNodeDef>;
  manifest: SubjectPackManifest | null;
  recentMistakes: RecentMistakeRecord[];
}): Promise<DailyStudyPlan> {
  const telemetry = collectCoachTelemetry(params.snapshot, params.kcGraph, params.manifest);
  const localPlan = buildLocalDailyPlan(telemetry, params.manifest, params.snapshot);

  if (!navigator.onLine) return localPlan;

  const availableLessons =
    params.manifest?.units.flatMap((u) =>
      u.lessons.map((l) => ({
        unitId: u.unitId,
        lessonId: l.lessonId,
        titleEn: l.officialTitleVerbatim,
      }))
    ) ?? [];

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 18000);

  try {
    const res = await fetch(apiUrl('/api/coach'), {
      method: 'POST',
      headers: apiHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        requestKind: 'daily_plan',
        subjectId: params.manifest?.subjectId ?? 'math-prep1',
        telemetry,
        completedLessonIds: params.snapshot.completedLessonIds,
        recentMistakes: params.recentMistakes.slice(-6),
        availableLessons,
      }),
    });
    window.clearTimeout(timer);
    if (!res.ok) return localPlan;

    const data = (await res.json()) as Partial<DailyStudyPlan & { fallback?: boolean }>;
    if (data.fallback || !data.headlineAr || !Array.isArray(data.missions) || data.missions.length === 0) {
      return localPlan;
    }

    const safeMissions = data.missions.slice(0, 3).map((m) => {
      let route = typeof m.route === 'string' && m.route.startsWith('#/') ? m.route : '#/practice/sprint';
      const shortMatch = route.match(/^#\/lesson\/([^/]+)$/);
      if (shortMatch) {
        const hit = availableLessons.find((l) => l.lessonId === shortMatch[1]);
        if (hit) route = `#/lesson/${hit.unitId}/${hit.lessonId}`;
      }
      return {
        titleEn: m.titleEn,
        titleAr: m.titleAr,
        reasonAr: m.reasonAr,
        route,
        kind: m.kind,
        durationMin: m.durationMin || 6,
      };
    });

    return {
      source: 'gemini-live',
      generatedAt: Date.now(),
      headlineAr: data.headlineAr,
      summaryAr: data.summaryAr || localPlan.summaryAr,
      speakableSummaryAr: data.speakableSummaryAr || data.summaryAr || localPlan.speakableSummaryAr,
      missions: safeMissions,
    };
  } catch {
    window.clearTimeout(timer);
    return localPlan;
  }
}

