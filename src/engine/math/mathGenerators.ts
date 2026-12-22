import type { PracticeItem } from '../types';

/**
 * LAW 07 — Code-Computed Parametric Mathematics Problem Generators (ZERO LLM Arithmetic!)
 * Every answer key, simplified fraction, sign, and diagnostic distractor (CALC, PROC, CONCEPT, TERM, PREREQ)
 * is computed deterministically in TypeScript.
 */

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.trunc(a));
  const y = Math.abs(Math.trunc(b));
  if (!x || !y) return 0;
  return (x / gcd(x, y)) * y;
}

export interface Fraction {
  num: number;
  den: number;
}

export function simplifyFraction(num: number, den: number): Fraction {
  if (den === 0) throw new Error('Division by zero');
  const sign = den < 0 ? -1 : 1;
  const n = sign * Math.trunc(num);
  const d = Math.abs(Math.trunc(den));
  if (n === 0) return { num: 0, den: 1 };
  const g = gcd(n, d);
  return { num: n / g, den: d / g };
}

export function formatFractionLatex(f: Fraction): string {
  const s = simplifyFraction(f.num, f.den);
  if (s.den === 1) return String(s.num);
  return s.num < 0 ? `-\\frac{${Math.abs(s.num)}}{${s.den}}` : `\\frac{${s.num}}{${s.den}}`;
}

export function formatFractionText(f: Fraction): string {
  const s = simplifyFraction(f.num, f.den);
  return s.den === 1 ? String(s.num) : `${s.num}/${s.den}`;
}

function seededPick<T>(arr: T[], seed: number): T {
  const idx = Math.abs(Math.trunc(seed)) % arr.length;
  return arr[idx];
}

export const MATH_GENERATOR_IDS = [
  'gen.proportion_solve',
  'gen.scale_drawing',
  'gen.proportional_division',
  'gen.percentage_discount_tax',
  'gen.integer_ops',
  'gen.rational_ops',
  'gen.linear_equation',
  'gen.stats_mean_missing',
  'gen.stats_pie_angle',
  'gen.stats_range_quartiles',
  'gen.geom_angle_relations',
  'gen.geom_parallel_angles',
  'gen.geom_triangle_angles',
  'gen.geom_polygon_angles',
  'gen.geom_coordinates',
] as const;

/**
 * Generates deterministic, code-computed Prep 1 Mathematics Practice Items
 */
export function generateMathProblem(generatorId: string, seed = Date.now()): PracticeItem {
  // 1. Solving Proportions (Cross Multiplication: a/b = c/x)
  if (generatorId === 'gen.proportion_solve') {
    const cases = [
      { a: 3, b: 4, mult: 5 },
      { a: 2, b: 5, mult: 6 },
      { a: 4, b: 7, mult: 3 },
      { a: 5, b: 8, mult: 4 },
      { a: 3, b: 7, mult: 6 },
      { a: 12, b: 16, mult: 7 / 4 }, // clean case handled below
    ].filter((c) => Number.isInteger(c.a * c.mult) && Number.isInteger(c.b * c.mult));
    const c = seededPick(cases, seed);
    const num2 = c.a * c.mult;
    const x = c.b * c.mult;
    const wrongAdd = c.b + (num2 - c.a); // Classic additive misconception!
    const wrongInvert = Math.max(1, Math.round((c.a * c.b) / num2));
    const wrongCalc = x + c.b;

    return {
      itemId: `gen-prop-${c.a}-${c.b}-${c.mult}-${seed % 10000}`,
      lessonId: 'u1-l1',
      kcId: 'u1.l1.solve_proportion',
      termKcId: 'term.proportion',
      prereqKcId: 'found.fractions_equiv',
      format: 'mcq',
      difficulty: 0.2,
      sourcePage: 4,
      generatorId,
      prompt: [
        { t: 'ar', v: 'لو عندنا الـ ' },
        { t: 'en', v: 'Proportion', arGloss: 'التناسب', termKcId: 'term.proportion' },
        { t: 'ar', v: ' ده: ' },
        { t: 'math', latex: `\\frac{${c.a}}{${c.b}} = \\frac{${num2}}{x}`, spokenAr: `${c.a} على ${c.b} تساوي ${num2} على إكس` },
        { t: 'ar', v: '، تبقى قيمة ' },
        { t: 'math', latex: 'x', spokenAr: 'إكس' },
        { t: 'ar', v: ' كام باستخدام ' },
        { t: 'en', v: 'Cross Multiplication', arGloss: 'الضرب التبادلي (المقص)', termKcId: 'term.cross_multiplication' },
        { t: 'ar', v: '؟' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: `x = ${x}`, spokenAr: `إكس تساوي ${x}` }],
          isCorrect: true,
        },
        {
          id: 'additive-trap',
          label: [{ t: 'math', latex: `x = ${wrongAdd}`, spokenAr: `إكس تساوي ${wrongAdd}` }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr: 'خلي بالك يا سندريلا! التناسب بالضرب والقسمة مش بالجمع. اضربي المقص: الطرفين = الوسطين.',
        },
        {
          id: 'invert-trap',
          label: [{ t: 'math', latex: `x = ${wrongInvert === x ? x - 2 : wrongInvert}`, spokenAr: `إكس تساوي ${wrongInvert === x ? x - 2 : wrongInvert}` }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'عكستِ المقص! اللي قدام x بنقسم عليه تحت في المقام.',
        },
        {
          id: 'calc-trap',
          label: [{ t: 'math', latex: `x = ${wrongCalc}`, spokenAr: `إكس تساوي ${wrongCalc}` }],
          isCorrect: false,
          errorCode: 'CALC',
          misconceptionAr: 'الطريقة صح، بس راجعي جدول الضرب والقسمة بهدوء.',
        },
      ],
      interventionCardIds: ['u1-l1-c3', 'u1-l1-c3-alt1'],
      spotlightHintAr: `اضربي المقص: ${c.a} × x = ${c.b} × ${num2}، وبعدين اقسمي على ${c.a}.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `x = \\frac{${c.b} \\times ${num2}}{${c.a}} = \\frac{${c.b * num2}}{${c.a}} = ${x}`,
          spokenAr: `${c.b} في ${num2} على ${c.a} يساوي ${x}`,
        },
      ],
      explanationAr: `بالمقص: ${c.a} × x = ${c.b} × ${num2} = ${c.b * num2}، نقسم على ${c.a} تطلع x = ${x}.`,
    };
  }

  // 2. Scale Drawing (Drawing cm & Real m -> Scale 1 : k)
  if (generatorId === 'gen.scale_drawing') {
    const cases = [
      { dCm: 3, rM: 18 },
      { dCm: 8, rM: 32 },
      { dCm: 2, rM: 6 },
      { dCm: 5, rM: 25 },
      { dCm: 4, rM: 20 },
    ];
    const c = seededPick(cases, seed);
    const rCm = c.rM * 100;
    const scaleDen = rCm / c.dCm;
    const noConvertDen = c.rM / c.dCm; // Classic PREREQ unit-conversion trap!

    return {
      itemId: `gen-scale-${c.dCm}-${c.rM}-${seed % 10000}`,
      lessonId: 'u1-l2',
      kcId: 'u1.l2.scale_drawing',
      termKcId: 'term.scale_drawing',
      prereqKcId: 'found.fractions_equiv',
      format: 'mcq',
      difficulty: 0.25,
      sourcePage: 8,
      generatorId,
      prompt: [
        { t: 'ar', v: 'لو الـ ' },
        { t: 'en', v: 'Length in drawing', arGloss: 'الطول في الرسم', termKcId: 'term.scale_drawing' },
        { t: 'ar', v: ' يساوي ' },
        { t: 'num', v: String(c.dCm), unit: 'cm' },
        { t: 'ar', v: ' والـ ' },
        { t: 'en', v: 'Real length', arGloss: 'الطول الحقيقي', termKcId: 'term.scale_drawing' },
        { t: 'ar', v: ' يساوي ' },
        { t: 'num', v: String(c.rM), unit: 'm' },
        { t: 'ar', v: '، يبقى الـ ' },
        { t: 'en', v: 'Scale Drawing', arGloss: 'مقياس الرسم', termKcId: 'term.scale_drawing' },
        { t: 'ar', v: ' كام؟' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: `1 : ${scaleDen}`, spokenAr: `واحد إلى ${scaleDen}` }],
          isCorrect: true,
        },
        {
          id: 'no-convert',
          label: [{ t: 'math', latex: `1 : ${noConvertDen}`, spokenAr: `واحد إلى ${noConvertDen}` }],
          isCorrect: false,
          errorCode: 'PREREQ',
          misconceptionAr: 'نسيتي تحوّلي المتر لسنتيمتر! لازم الوحدتين يبقوا زي بعض الأول (1 m = 100 cm).',
        },
        {
          id: 'ten-instead-hundred',
          label: [{ t: 'math', latex: `1 : ${scaleDen / 10}`, spokenAr: `واحد إلى ${scaleDen / 10}` }],
          isCorrect: false,
          errorCode: 'CALC',
          misconceptionAr: 'المتر فيه 100 سنتيمتر مش 10 — اضربي في 100.',
        },
        {
          id: 'flipped',
          label: [{ t: 'math', latex: `${scaleDen} : 1`, spokenAr: `${scaleDen} إلى واحد` }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'ده تصغير (Minimization) مش تكبير! الطول في الرسم فوق والحقيقي تحت.',
        },
      ],
      interventionCardIds: ['u1-l2-c1', 'u1-l2-c1-alt1'],
      spotlightHintAr: `حوّلي ${c.rM} m لسنتيمتر (${c.rM} × 100 = ${rCm} cm) وبعدين بسطي ${c.dCm} : ${rCm}.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `\\text{Scale} = \\frac{${c.dCm}\\text{ cm}}{${c.rM} \\times 100\\text{ cm}} = \\frac{${c.dCm}}{${rCm}} = 1 : ${scaleDen}`,
          spokenAr: `${c.dCm} على ${rCm} يساوي واحد إلى ${scaleDen}`,
        },
      ],
      explanationAr: `نحوّل ${c.rM} متر إلى ${rCm} سم، وبعدين نقسم الحدين على ${c.dCm} يطلع مقياس الرسم 1 : ${scaleDen}.`,
    };
  }

  // 3. Proportional Division (Total divided in ratio r1 : r2)
  if (generatorId === 'gen.proportional_division') {
    const cases = [
      { total: 180, r1: 2, r2: 1, unit: 'LE' },
      { total: 3600, r1: 3, r2: 2, unit: 'LE' },
      { total: 63, r1: 4, r2: 5, unit: 'feddans' },
      { total: 81, r1: 2, r2: 7, unit: 'feddans' },
      { total: 1080, r1: 7, r2: 5, unit: 'LE' },
    ];
    const c = seededPick(cases, seed);
    const sum = c.r1 + c.r2;
    const partVal = c.total / sum;
    const s1 = partVal * c.r1;
    const s2 = partVal * c.r2;
    const smaller = Math.min(s1, s2);
    const larger = Math.max(s1, s2);

    return {
      itemId: `gen-propdiv-${c.total}-${c.r1}-${c.r2}-${seed % 10000}`,
      lessonId: 'u1-l2',
      kcId: 'u1.l2.proportional_division',
      termKcId: 'term.proportional_division',
      prereqKcId: 'found.fractions_equiv',
      format: 'problem',
      difficulty: 0.25,
      sourcePage: 9,
      generatorId,
      prompt: [
        { t: 'ar', v: 'وزّعنا ' },
        { t: 'num', v: String(c.total), unit: c.unit },
        { t: 'ar', v: ' بين شخصين بنسبة ' },
        { t: 'math', latex: `${c.r1} : ${c.r2}`, spokenAr: `${c.r1} إلى ${c.r2}` },
        { t: 'ar', v: ' باستخدام ' },
        { t: 'en', v: 'Proportional Division', arGloss: 'التقسيم التناسبي', termKcId: 'term.proportional_division' },
        { t: 'ar', v: '. احسبي نصيب الشخص الأصغر.' },
      ],
      problemSteps: [
        {
          stepId: 'sum',
          labelAr: 'مجموع الأجزاء',
          labelEn: 'Sum of parts',
          expectedExpr: String(sum),
          numericAnswer: sum,
          tolerance: 0.01,
          hintAr: `اجمعي حدي النسبة: ${c.r1} + ${c.r2}`,
        },
        {
          stepId: 'part',
          labelAr: 'قيمة الجزء',
          labelEn: 'Part value',
          expectedExpr: String(partVal),
          numericAnswer: partVal,
          tolerance: 0.01,
          hintAr: `اقسمي الإجمالي (${c.total}) على مجموع الأجزاء (${sum})`,
        },
        {
          stepId: 'res',
          labelAr: 'النصيب الأصغر',
          labelEn: 'Smaller share',
          expectedExpr: String(smaller),
          numericAnswer: smaller,
          tolerance: 0.01,
          unit: c.unit,
          hintAr: `اضربي قيمة الجزء (${partVal}) في الرقم الأصغر (${Math.min(c.r1, c.r2)})`,
        },
      ],
      interventionCardIds: ['u1-l2-c2', 'u1-l2-c2-alt1'],
      spotlightHintAr: '٣ خطوات ثابتة: (١) اجمعي الأجزاء (٢) اقسمي الإجمالي على المجموع تجيبي قيمة الجزء (٣) اضربي في النسبة المطلوبة.',
      workedSolutionAr: [
        {
          t: 'math',
          latex: `\\text{Sum} = ${c.r1}+${c.r2}=${sum},\\; \\text{Part} = \\frac{${c.total}}{${sum}}=${partVal},\\; \\text{Smaller} = ${Math.min(c.r1, c.r2)} \\times ${partVal} = ${smaller}`,
          spokenAr: `مجموع الأجزاء ${sum}، قيمة الجزء ${partVal}، والنصيب الأصغر ${smaller} والأكبر ${larger}`,
        },
      ],
      explanationAr: `مجموع الأجزاء = ${sum}، قيمة الجزء = ${c.total} ÷ ${sum} = ${partVal}، إذن النصيب الأصغر = ${smaller} ${c.unit} (والأكبر = ${larger} ${c.unit}).`,
    };
  }

  // 4. Percentage Discount / Tax
  if (generatorId === 'gen.percentage_discount_tax') {
    const cases = [
      { price: 500, rate: 20, mode: 'discount' as const },
      { price: 1200, rate: 15, mode: 'discount' as const },
      { price: 400, rate: 10, mode: 'tax' as const },
      { price: 3500, rate: 10, mode: 'tax' as const },
      { price: 180, rate: 15, mode: 'tax' as const },
    ];
    const c = seededPick(cases, seed);
    const delta = Number(((c.price * c.rate) / 100).toFixed(2));
    const finalPrice = c.mode === 'discount' ? c.price - delta : c.price + delta;
    const wrongOp = c.mode === 'discount' ? c.price + delta : c.price - delta;

    return {
      itemId: `gen-pct-${c.mode}-${c.price}-${c.rate}-${seed % 10000}`,
      lessonId: 'u1-l2',
      kcId: 'u1.l2.percentage_apps',
      termKcId: c.mode === 'discount' ? 'term.discount' : 'term.tax',
      prereqKcId: 'found.fractions_equiv',
      format: 'mcq',
      difficulty: 0.25,
      sourcePage: 10,
      generatorId,
      prompt: [
        { t: 'ar', v: 'منتج سعره الأصلي ' },
        { t: 'num', v: String(c.price), unit: 'LE' },
        {
          t: 'ar',
          v: c.mode === 'discount' ? ' وعليه ' : ' وهنضيف عليه ',
        },
        {
          t: 'en',
          v: c.mode === 'discount' ? 'Discount' : 'Tax / Profit',
          arGloss: c.mode === 'discount' ? 'خصم' : 'ضريبة أو ربح',
          termKcId: c.mode === 'discount' ? 'term.discount' : 'term.tax',
        },
        { t: 'ar', v: ' بنسبة ' },
        { t: 'math', latex: `${c.rate}\\%`, spokenAr: `${c.rate} في المية` },
        { t: 'ar', v: '. السعر النهائي هيبقى كام؟' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'num', v: String(finalPrice), unit: 'LE' }],
          isCorrect: true,
        },
        {
          id: 'only-delta',
          label: [{ t: 'num', v: String(delta), unit: 'LE' }],
          isCorrect: false,
          errorCode: 'INCOMPLETE',
          misconceptionAr: `ده قيمة الـ ${c.mode === 'discount' ? 'خصم' : 'الزيادة'} بس! لسه لازم ${c.mode === 'discount' ? 'نطرحه من' : 'نجمعه على'} السعر الأصلي.`,
        },
        {
          id: 'wrong-sign',
          label: [{ t: 'num', v: String(wrongOp), unit: 'LE' }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr:
            c.mode === 'discount'
              ? 'الخصم (Discount) بينقّص السعر مش بيزوّده!'
              : 'الضريبة أو الربح (Tax/Profit) بتزوّد السعر مش بتنقصه!',
        },
        {
          id: 'subtract-rate',
          label: [{ t: 'num', v: String(c.mode === 'discount' ? c.price - c.rate : c.price + c.rate), unit: 'LE' }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: `${c.rate}% نسبة مئوية مش ${c.rate} جنيه! احسبي ${c.price} × ${c.rate}/100 الأول.`,
        },
      ],
      interventionCardIds: ['u1-l2-c3', 'u1-l2-c3-alt1'],
      spotlightHintAr: `احسبي القيمة الأول: ${c.price} × (${c.rate} ÷ 100) = ${delta}، وبعدين ${c.mode === 'discount' ? 'اطرحيها من' : 'اجمعيها على'} ${c.price}.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `${c.price} \\times \\frac{${c.rate}}{100} = ${delta} \\implies ${c.price} ${c.mode === 'discount' ? '-' : '+'} ${delta} = ${finalPrice}\\text{ LE}`,
          spokenAr: `القيمة ${delta} والسعر النهائي ${finalPrice} جنيه`,
        },
      ],
      explanationAr: `قيمة الـ ${c.rate}% = ${delta} LE، فالسعر النهائي = ${c.price} ${c.mode === 'discount' ? '-' : '+'} ${delta} = ${finalPrice} LE.`,
    };
  }

  // 5. Operations on Integers (Signed Subtraction & Multiplication)
  if (generatorId === 'gen.integer_ops') {
    const cases = [
      { a: -5, b: -3, op: '-' as const },
      { a: -7, b: -1, op: '-' as const },
      { a: -8, b: -3, op: '×' as const },
      { a: -6, b: 4, op: '×' as const },
      { a: 6, b: -8, op: '-' as const },
      { a: -13, b: 7, op: '+' as const },
    ];
    const c = seededPick(cases, seed);
    const ans = c.op === '-' ? c.a - c.b : c.op === '×' ? c.a * c.b : c.a + c.b;
    const signFlip = -ans;
    const wrongAdd = c.op === '-' ? c.a + c.b : c.op === '×' ? c.a + c.b : c.a - c.b;
    const wrongMag = ans > 0 ? ans + 2 : ans - 2;

    const exprLatex =
      c.op === '-'
        ? `${c.a} - (${c.b})`
        : c.op === '×'
          ? `(${c.a}) \\times (${c.b})`
          : `${c.a} + ${c.b}`;

    return {
      itemId: `gen-int-${c.a}-${c.b}-${seed % 10000}`,
      lessonId: 'u1-l4',
      kcId: c.op === '×' ? 'u1.l4.integer_mul_div' : 'u1.l4.integer_add_sub',
      termKcId: 'term.integers',
      prereqKcId: 'found.signed_integers',
      format: 'mcq',
      difficulty: 0.2,
      sourcePage: 21,
      generatorId,
      prompt: [
        { t: 'ar', v: 'احسبي ناتج العملية في مجموعة الأعداد الصحيحة ' },
        { t: 'en', v: 'Integers (Z)', arGloss: 'الأعداد الصحيحة', termKcId: 'term.integers' },
        { t: 'ar', v: ': ' },
        { t: 'math', latex: exprLatex, spokenAr: `${c.a} ${c.op === '-' ? 'ناقص' : c.op === '×' ? 'في' : 'زائد'} ${c.b}` },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: String(ans), spokenAr: String(ans) }],
          isCorrect: true,
        },
        {
          id: 'sign-flip',
          label: [{ t: 'math', latex: String(signFlip === ans ? ans + 4 : signFlip), spokenAr: String(signFlip === ans ? ans + 4 : signFlip) }],
          isCorrect: false,
          errorCode: 'CALC',
          misconceptionAr: 'الرقم صح بس الإشارة معكوسة! افتكري قاعدة الإشارات بهدوء.',
        },
        {
          id: 'wrong-op',
          label: [{ t: 'math', latex: String(wrongAdd === ans || wrongAdd === signFlip ? ans - 4 : wrongAdd), spokenAr: String(wrongAdd) }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr:
            c.op === '-'
              ? 'خلي بالك: ناقص السالب (- (-)) بتتحول لزائد (+)! حوّلي الطرح لجمع المعكوس الأول.'
              : 'راجعي العملية المطلوبة وإشارة كل عدد قبل ما تجمعي أو تضربي.',
        },
        {
          id: 'wrong-mag',
          label: [{ t: 'math', latex: String(wrongMag), spokenAr: String(wrongMag) }],
          isCorrect: false,
          errorCode: 'CALC',
          misconceptionAr: 'راجعي الحساب تاني على خط الأعداد أو بالقيمة المطلقة.',
        },
      ],
      interventionCardIds: ['u1-l4-c2', 'u1-l4-c2-alt1'],
      spotlightHintAr:
        c.op === '-'
          ? 'حوّلي الطرح لجمع المعكوس: a - b = a + (-b)، ولو في سالبين ورا بعض يقلبوا موجب (+).'
          : c.op === '×'
            ? 'في الضرب: إشارتين متشابهتين = موجب (+)، وإشارتين مختلفتين = سالب (-).'
            : 'في الجمع بإشارتين مختلفتين: نطرح القيم المطلقة وناخد إشارة العدد الأكبر في القيمة المطلقة.',
      workedSolutionAr: [
        {
          t: 'math',
          latex:
            c.op === '-'
              ? `${c.a} - (${c.b}) = ${c.a} + ${-c.b} = ${ans}`
              : `${exprLatex} = ${ans}`,
          spokenAr: `الناتج يساوي ${ans}`,
        },
      ],
      explanationAr: `الناتج المظبوط = ${ans}. دايماً ظبّطي الإشارات الأول قبل ما تكتبي الرقم النهائي.`,
    };
  }

  // 6. Operations on Rational Numbers (Fraction Addition / Division)
  if (generatorId === 'gen.rational_ops') {
    const cases = [
      { n1: 3, d1: 5, n2: 7, d2: 10, op: 'sub_from' as const }, // 7/10 - 3/5 = 1/10
      { n1: 1, d1: 4, n2: 3, d2: 4, op: 'sub_from' as const },  // 3/4 - 1/4 = 1/2
      { n1: 2, d1: 5, n2: -2, d2: 3, op: 'div' as const },      // (2/5) ÷ (-2/3) = -3/5
      { n1: -10, d1: 3, n2: -5, d2: 3, op: 'div' as const },    // (-10/3) ÷ (-5/3) = 2
      { n1: 3, d1: 5, n2: 2, d2: 3, op: 'add' as const },       // 3/5 + 2/3 = 19/15
    ];
    const c = seededPick(cases, seed);
    let res: Fraction;
    let promptSpans: PracticeItem['prompt'];
    let wrong1: Fraction;
    let wrong2: Fraction;
    let wrong3: Fraction;

    if (c.op === 'sub_from') {
      res = simplifyFraction(c.n2 * c.d1 - c.n1 * c.d2, c.d1 * c.d2);
      wrong1 = simplifyFraction(-res.num, res.den); // Reversed "subtract A from B" (LANG_READ!)
      wrong2 = simplifyFraction(c.n2 + c.n1, c.d2);
      wrong3 = simplifyFraction(c.n2 - c.n1, c.d2);
      promptSpans = [
        { t: 'ar', v: 'ما ناتج طرح ' },
        { t: 'math', latex: formatFractionLatex({ num: c.n1, den: c.d1 }), spokenAr: `${c.n1} على ${c.d1}` },
        { t: 'ar', v: ' من (subtract ... from) ' },
        { t: 'math', latex: formatFractionLatex({ num: c.n2, den: c.d2 }), spokenAr: `${c.n2} على ${c.d2}` },
        { t: 'ar', v: ' في أبسط صورة؟' },
      ];
    } else if (c.op === 'div') {
      res = simplifyFraction(c.n1 * c.d2, c.d1 * c.n2);
      wrong1 = simplifyFraction(c.n1 * c.n2, c.d1 * c.d2); // Multiplied instead of flipping!
      wrong2 = simplifyFraction(-res.num, res.den);
      wrong3 = simplifyFraction(res.den, res.num || 1);
      promptSpans = [
        { t: 'ar', v: 'احسبي ناتج القسمة في ' },
        { t: 'en', v: 'Rational Numbers (Q)', arGloss: 'الأعداد النسبية', termKcId: 'term.rational_numbers' },
        { t: 'ar', v: ': ' },
        {
          t: 'math',
          latex: `${formatFractionLatex({ num: c.n1, den: c.d1 })} \\div (${formatFractionLatex({ num: c.n2, den: c.d2 })})`,
          spokenAr: 'قسمة عددين نسبيين',
        },
      ];
    } else {
      res = simplifyFraction(c.n1 * c.d2 + c.n2 * c.d1, c.d1 * c.d2);
      wrong1 = simplifyFraction(c.n1 + c.n2, c.d1 + c.d2); // Classic add-denominators trap!
      wrong2 = simplifyFraction(c.n1 + c.n2, c.d1 * c.d2);
      wrong3 = simplifyFraction(res.num - 2, res.den);
      promptSpans = [
        { t: 'ar', v: 'احسبي ناتج الجمع في أبسط صورة: ' },
        {
          t: 'math',
          latex: `${formatFractionLatex({ num: c.n1, den: c.d1 })} + ${formatFractionLatex({ num: c.n2, den: c.d2 })}`,
          spokenAr: 'جمع كسرين',
        },
      ];
    }

    const ansText = formatFractionText(res);
    const dedup = (f: Fraction, fallbackNum: number): Fraction => {
      const t = formatFractionText(f);
      if (t === ansText) return simplifyFraction(res.num + fallbackNum, res.den);
      return f;
    };
    const d1 = dedup(wrong1, 1);
    const d2 = dedup(wrong2, 2);
    const d3 = dedup(wrong3, -1);

    return {
      itemId: `gen-rat-${c.op}-${c.n1}-${c.d1}-${seed % 10000}`,
      lessonId: 'u1-l5',
      kcId: c.op === 'div' ? 'u1.l5.rational_mul_div' : 'u1.l5.rational_add_sub',
      termKcId: 'term.rational_numbers',
      prereqKcId: 'found.lcm_gcf',
      format: 'mcq',
      difficulty: 0.3,
      sourcePage: 26,
      generatorId,
      prompt: promptSpans,
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: formatFractionLatex(res), spokenAr: ansText }],
          isCorrect: true,
        },
        {
          id: 'trap1',
          label: [{ t: 'math', latex: formatFractionLatex(d1), spokenAr: formatFractionText(d1) }],
          isCorrect: false,
          errorCode: c.op === 'sub_from' ? 'LANG_READ' : 'PROC',
          misconceptionAr:
            c.op === 'sub_from'
              ? 'خلي بالك من كلمة from! اللي بعد from بيتكتب الأول.'
              : c.op === 'div'
                ? 'في القسمة بنثبّت الأول ونقلب القسمة ضرب ونشقلب الكسر التاني!'
                : 'ما ينفعش نجمع المقامات! لازم نوحّد المقامات الأول.',
        },
        {
          id: 'trap2',
          label: [{ t: 'math', latex: formatFractionLatex(d2), spokenAr: formatFractionText(d2) }],
          isCorrect: false,
          errorCode: 'CALC',
          misconceptionAr: 'راجعي الإشارة وتوحيد المقامات بالراحة.',
        },
        {
          id: 'trap3',
          label: [{ t: 'math', latex: formatFractionLatex(d3), spokenAr: formatFractionText(d3) }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'تأكدي من تبسيط الكسر لأبسط صورة.',
        },
      ],
      interventionCardIds: ['u1-l5-c2', 'u1-l5-c2-alt1'],
      spotlightHintAr:
        c.op === 'div'
          ? 'قاعدة القسمة في Q: ثبّت الأول، اقلب القسمة ضرب (×)، وشقلب الكسر التاني (المعكوس الضربي).'
          : 'وحّدي المقامات الأول (LCM)، وبعدين اجمعي أو اطرحي البسط بس، وبسّطي الناتج.',
      workedSolutionAr: [
        { t: 'math', latex: `= ${formatFractionLatex(res)}`, spokenAr: `الناتج في أبسط صورة ${ansText}` },
      ],
      explanationAr: `الناتج في أبسط صورة هو ${ansText}.`,
    };
  }

  // 8. Statistics: Arithmetic Mean & Missing Value / Frequency Mean
  if (generatorId === 'gen.stats_mean_missing') {
    const cases = [
      { vals: [3, 5, 9, 7], mean: 6, missing: 6 },
      { vals: [12, 18, 14, 16], mean: 15, missing: 15 },
      { vals: [8, 10, 6, 12], mean: 9, missing: 9 },
      { vals: [4, 7, 11, 10], mean: 8, missing: 8 },
      { vals: [15, 20, 25, 10], mean: 18, missing: 20 },
    ];
    const c = seededPick(cases, seed);
    const n = c.vals.length + 1;
    const totalSum = c.mean * n;
    const knownSum = c.vals.reduce((s, v) => s + v, 0);
    const ans = totalSum - knownSum;
    const wrongDivBy4 = c.mean * c.vals.length - knownSum;
    const wrongAvgKnown = Math.round(knownSum / c.vals.length);

    return {
      itemId: `gen-mean-${c.mean}-${ans}-${seed % 10000}`,
      lessonId: 'u3-l2',
      kcId: 'u3.l2.arithmetic_mean_raw',
      termKcId: 'term.arithmetic_mean',
      format: 'problem',
      difficulty: 0.25,
      sourcePage: 56,
      generatorId,
      prompt: [
        { t: 'ar', v: 'لو كان الـ ' },
        { t: 'en', v: 'Arithmetic Mean', arGloss: 'الوسط الحسابي', termKcId: 'term.arithmetic_mean' },
        { t: 'ar', v: ' للقيم ' },
        { t: 'math', latex: `${c.vals.join(',\\; ')},\\; x`, spokenAr: `${c.vals.join(' و ')} و إكس` },
        { t: 'ar', v: ' بيساوي ' },
        { t: 'math', latex: String(c.mean), spokenAr: String(c.mean) },
        { t: 'ar', v: '، احسبي قيمة ' },
        { t: 'math', latex: 'x', spokenAr: 'إكس' },
        { t: 'ar', v: ' خطوة بخطوة.' },
      ],
      problemSteps: [
        {
          stepId: 'total',
          labelAr: `مجموع الـ ${n} قيم (${c.mean} × ${n})`,
          labelEn: `Total Sum = ${c.mean} × ${n}`,
          expectedExpr: String(totalSum),
          numericAnswer: totalSum,
          tolerance: 0.01,
          hintAr: `اضربي الوسط الحسابي (${c.mean}) في عدد القيم كلهم (${n})، متنسِيش تعدّي x معاهم!`,
        },
        {
          stepId: 'res',
          labelAr: `قيمة x (${totalSum} − ${knownSum})`,
          labelEn: 'x =',
          expectedExpr: String(ans),
          numericAnswer: ans,
          tolerance: 0.01,
          hintAr: `اطرحي مجموع الأرقام المعلومة (${knownSum}) من المجموع الكلي (${totalSum}).`,
        },
      ],
      interventionCardIds: ['u3-l2-c1', 'u3-l2-c1-alt1'],
      spotlightHintAr: `المجموع الكلي = الوسط الحسابي × عدد القيم (${c.mean} × ${n} = ${totalSum})، وبعدين نطرح ${knownSum} تطلع x = ${ans}.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `\\text{Sum} = ${c.mean} \\times ${n} = ${totalSum} \\implies x = ${totalSum} - ${knownSum} = ${ans}`,
          spokenAr: `المجموع الكلي ${totalSum} وإكس تساوي ${ans}`,
        },
      ],
      explanationAr: `عدد القيم = ${n} (مش ${c.vals.length}، عشان x معاهم! ولو قسمتِ على ${c.vals.length} هيطلع ${wrongDivBy4} وده فخ مشهور، والمتوسط المبدئي ${wrongAvgKnown}). إذن المجموع الكلي = ${totalSum} و x = ${ans}.`,
    };
  }

  // 9. Statistics: Pie Chart Central Angle (f / total * 360°)
  if (generatorId === 'gen.stats_pie_angle') {
    const cases = [
      { label: 'Math', f: 250, total: 600 },
      { label: 'Science', f: 200, total: 600 },
      { label: 'Football', f: 70, total: 200 },
      { label: 'Basketball', f: 50, total: 200 },
      { label: 'Reading', f: 15, total: 60 },
      { label: 'Art', f: 30, total: 120 },
    ];
    const c = seededPick(cases, seed);
    const angle = Math.round((c.f / c.total) * 360);
    const pct = Math.round((c.f / c.total) * 100);
    const wrong180 = Math.round((c.f / c.total) * 180);
    const wrongComp = Math.max(10, 360 - angle);

    return {
      itemId: `gen-pie-${c.f}-${c.total}-${seed % 10000}`,
      lessonId: 'u3-l3',
      kcId: 'u3.l3.pie_central_angle',
      termKcId: 'term.pie_chart',
      format: 'mcq',
      difficulty: 0.25,
      sourcePage: 61,
      generatorId,
      prompt: [
        { t: 'ar', v: 'في ' },
        { t: 'en', v: 'Pie Chart', arGloss: 'القطاعات الدائرية', termKcId: 'term.pie_chart' },
        { t: 'ar', v: '، لو عدد الطلاب اللي بيحبوا ' },
        { t: 'en_text', v: c.label },
        { t: 'ar', v: ' هو ' },
        { t: 'num', v: String(c.f) },
        { t: 'ar', v: ' من إجمالي ' },
        { t: 'num', v: String(c.total) },
        { t: 'ar', v: ' طالب، يبقى قياس الزاوية المركزية للقطاع كام؟' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: `${angle}^{\\circ}`, spokenAr: `${angle} درجة` }],
          isCorrect: true,
        },
        {
          id: 'pct-trap',
          label: [{ t: 'math', latex: `${pct}^{\\circ}`, spokenAr: `${pct} درجة` }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr: `ده النسبة المئوية (${pct}%) مش الزاوية المركزية! الزاوية بنضرب في 360° مش في 100.`,
        },
        {
          id: 'half-circle-trap',
          label: [{ t: 'math', latex: `${wrong180}^{\\circ}`, spokenAr: `${wrong180} درجة` }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'مجموع زوايا الدائرة كلها 360° مش 180° — اضربي الكسر في 360°.',
        },
        {
          id: 'rest-trap',
          label: [{ t: 'math', latex: `${wrongComp === angle ? angle + 30 : wrongComp}^{\\circ}`, spokenAr: `${wrongComp === angle ? angle + 30 : wrongComp} درجة` }],
          isCorrect: false,
          errorCode: 'CALC',
          misconceptionAr: 'دي زاوية باقي الدائرة! احنا عايزين زاوية القطاع المطلوب نفسه.',
        },
      ],
      interventionCardIds: ['u3-l3-c2', 'u3-l3-c2-alt1'],
      spotlightHintAr: `القاعدة الذهبية: الزاوية المركزية = (التكرار ÷ الإجمالي) × 360° = (${c.f} ÷ ${c.total}) × 360°.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `\\text{Central Angle} = \\frac{${c.f}}{${c.total}} \\times 360^{\\circ} = ${angle}^{\\circ}`,
          spokenAr: `${c.f} على ${c.total} في 360 تساوي ${angle} درجة`,
        },
      ],
      explanationAr: `نضرب الكسر (${c.f}/${c.total}) في 360° تطلع الزاوية المركزية = ${angle}°.`,
    };
  }

  // 10. Statistics: Range, Median & Mode
  if (generatorId === 'gen.stats_range_quartiles') {
    const cases = [
      { data: [12, 18, 7, 25, 15], range: 18, median: 15 },
      { data: [24, 14, 16, 12, 22], range: 12, median: 16 },
      { data: [30, 11, 19, 23, 17], range: 19, median: 19 },
      { data: [9, 27, 15, 21, 13], range: 18, median: 15 },
    ];
    const c = seededPick(cases, seed);
    const sorted = [...c.data].sort((a, b) => a - b);
    const minVal = sorted[0];
    const maxVal = sorted[sorted.length - 1];
    const range = maxVal - minVal;
    const median = sorted[2];
    const wrongUnorderedMid = c.data[2];

    return {
      itemId: `gen-stats-rm-${range}-${median}-${seed % 10000}`,
      lessonId: 'u3-l1',
      kcId: 'u3.l1.stem_box_misleading',
      termKcId: 'term.box_plot',
      format: 'mcq',
      difficulty: 0.2,
      sourcePage: 50,
      generatorId,
      prompt: [
        { t: 'ar', v: 'لمجموعة البيانات ' },
        { t: 'math', latex: c.data.join(',\\; '), spokenAr: c.data.join(' و ') },
        { t: 'ar', v: '، إيه قيمة الـ ' },
        { t: 'en', v: 'Median', arGloss: 'الوسيط', termKcId: 'term.median_mode' },
        { t: 'ar', v: ' (بعد الترتيب التصاعدي)؟' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: String(median), spokenAr: String(median) }],
          isCorrect: true,
        },
        {
          id: 'unsorted-mid',
          label: [{ t: 'math', latex: String(wrongUnorderedMid === median ? maxVal : wrongUnorderedMid), spokenAr: String(wrongUnorderedMid === median ? maxVal : wrongUnorderedMid) }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'خلي بالك يا سندريلا! لازم نرتّب الأرقام تصاعدياً الأول قبل ما ناخد الرقم اللي في النص.',
        },
        {
          id: 'range-trap',
          label: [{ t: 'math', latex: String(range === median ? range + 2 : range), spokenAr: String(range === median ? range + 2 : range) }],
          isCorrect: false,
          errorCode: 'TERM',
          misconceptionAr: 'ده الـ Range (أكبر قيمة ناقص أصغر قيمة)، إنما الـ Median هو القيمة الوسطى بعد الترتيب.',
        },
        {
          id: 'min-trap',
          label: [{ t: 'math', latex: String(minVal), spokenAr: String(minVal) }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr: 'دي أصغر قيمة (Minimum) مش الوسيط (Median).',
        },
      ],
      interventionCardIds: ['u3-l1-c3', 'u3-l1-c3-alt1'],
      spotlightHintAr: `رتّبيهم من الصغير للكبير الأول: ${sorted.join(', ')}، وخدي الرقم اللي في النص بالظبط.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `${sorted.join(' < ')} \\implies \\text{Median} = ${median},\\; \\text{Range} = ${maxVal} - ${minVal} = ${range}`,
          spokenAr: `الوسيط ${median} والمدى ${range}`,
        },
      ],
      explanationAr: `بعد الترتيب: ${sorted.join(', ')}، القيمة الوسطى (Median) هي ${median} (والمدى Range = ${maxVal} - ${minVal} = ${range}).`,
    };
  }

  // 11. Geometry: Complementary (90°), Supplementary (180°), Reflex (360°) & Point Sum
  if (generatorId === 'gen.geom_angle_relations') {
    const cases = [
      { angle: 35, mode: 'comp' as const },
      { angle: 50, mode: 'comp' as const },
      { angle: 115, mode: 'supp' as const },
      { angle: 65, mode: 'supp' as const },
      { angle: 120, mode: 'reflex' as const },
      { angle: 100, mode: 'reflex' as const },
    ];
    const c = seededPick(cases, seed);
    const targetSum = c.mode === 'comp' ? 90 : c.mode === 'supp' ? 180 : 360;
    const ans = targetSum - c.angle;
    const wrongAlt1 = (c.mode === 'comp' ? 180 : c.mode === 'supp' ? 90 : 180) - c.angle;
    const wrongAlt2 = c.mode === 'reflex' ? 360 - ans : 360 - c.angle;
    const termEn =
      c.mode === 'comp'
        ? 'Complementary Angle'
        : c.mode === 'supp'
          ? 'Supplementary Angle'
          : 'Reflex Angle';
    const termAr =
      c.mode === 'comp' ? 'الزاوية المتممة (90°)' : c.mode === 'supp' ? 'الزاوية المكملة (180°)' : 'الزاوية المنعكسة (360°)';

    return {
      itemId: `gen-angle-${c.mode}-${c.angle}-${seed % 10000}`,
      lessonId: 'u4-l1',
      kcId: c.mode === 'reflex' ? 'u4.l1.angle_types' : 'u4.l1.angle_relations',
      termKcId: c.mode === 'reflex' ? 'term.reflex_angle' : 'term.complementary_supplementary',
      format: 'mcq',
      difficulty: 0.2,
      sourcePage: 71,
      generatorId,
      prompt: [
        { t: 'ar', v: 'لو قياس زاوية بيساوي ' },
        { t: 'math', latex: `${c.angle}^{\\circ}`, spokenAr: `${c.angle} درجة` },
        { t: 'ar', v: '، يبقى قياس الـ ' },
        { t: 'en', v: termEn, arGloss: termAr, termKcId: c.mode === 'reflex' ? 'term.reflex_angle' : 'term.complementary_supplementary' },
        { t: 'ar', v: ' بتاعتها كام؟' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: `${ans}^{\\circ}`, spokenAr: `${ans} درجة` }],
          isCorrect: true,
        },
        {
          id: 'wrong-sum-1',
          label: [{ t: 'math', latex: `${Math.abs(wrongAlt1) === ans ? ans + 20 : Math.abs(wrongAlt1)}^{\\circ}`, spokenAr: `${Math.abs(wrongAlt1)} درجة` }],
          isCorrect: false,
          errorCode: 'TERM',
          misconceptionAr: 'اتلخبطتي بين 90° (Complementary) و 180° (Supplementary) و 360° (Reflex)! راجعي المصطلح.',
        },
        {
          id: 'wrong-sum-2',
          label: [{ t: 'math', latex: `${wrongAlt2 === ans ? ans - 10 : wrongAlt2}^{\\circ}`, spokenAr: `${wrongAlt2} درجة` }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr: `لازم نطرح من ${targetSum}°: ${targetSum}° − ${c.angle}° = ${ans}°.`,
        },
        {
          id: 'same-trap',
          label: [{ t: 'math', latex: `${c.angle}^{\\circ}`, spokenAr: `${c.angle} درجة` }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr: 'الزاوية المتساوية هي الـ Vertically Opposite (المتقابلة بالرأس)، مش المطلوب هنا.',
        },
      ],
      interventionCardIds: ['u4-l1-c2', 'u4-l1-c2-alt1'],
      spotlightHintAr: `Complementary = 90° | Supplementary = 180° | Reflex = 360°. اطرحي ${c.angle}° من ${targetSum}°.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `${targetSum}^{\\circ} - ${c.angle}^{\\circ} = ${ans}^{\\circ}`,
          spokenAr: `${targetSum} ناقص ${c.angle} يساوي ${ans} درجة`,
        },
      ],
      explanationAr: `${termEn} معناها نطرح من ${targetSum}°، إذن ${targetSum}° − ${c.angle}° = ${ans}°.`,
    };
  }

  // 12. Geometry: Parallel Lines & Transversal (F, Z, U + Broken Transversal)
  if (generatorId === 'gen.geom_parallel_angles') {
    const cases = [
      { a1: 50, a2: 120, mode: 'beak' as const },  // 50 + (180-120) = 110°
      { a1: 45, a2: 100, mode: 'beak' as const },  // 45 + 80 = 125°
      { a1: 60, a2: 110, mode: 'beak' as const },  // 60 + 70 = 130°
      { a1: 130, a2: 0, mode: 'cointerior' as const }, // 180 - 130 = 50°
      { a1: 115, a2: 0, mode: 'cointerior' as const }, // 180 - 115 = 65°
    ];
    const c = seededPick(cases, seed);
    const ans = c.mode === 'beak' ? c.a1 + (180 - c.a2) : 180 - c.a1;
    const wrongEqual = c.mode === 'beak' ? c.a1 + c.a2 : c.a1;
    const wrongSub = c.mode === 'beak' ? Math.abs(c.a2 - c.a1) : 90 - Math.min(85, c.a1);
    const wrongDiff = ans + 15;

    return {
      itemId: `gen-par-${c.mode}-${c.a1}-${c.a2}-${seed % 10000}`,
      lessonId: 'u4-l2',
      kcId: c.mode === 'beak' ? 'u4.l2.parallel_proof_beak' : 'u4.l2.parallel_fzu',
      termKcId: 'term.corresponding_alternating',
      format: 'mcq',
      difficulty: 0.3,
      sourcePage: 79,
      generatorId,
      prompt:
        c.mode === 'beak'
          ? [
              { t: 'ar', v: 'عندنا ثلاث مستقيمات متوازية ' },
              { t: 'math', latex: '\\overrightarrow{AB} \\parallel \\overrightarrow{EM} \\parallel \\overrightarrow{CF}', spokenAr: 'A B يوازي E M يوازي C F' },
              { t: 'ar', v: '؛ الزاوية فوق بحرف Z تساوي ' },
              { t: 'math', latex: `${c.a1}^{\\circ}`, spokenAr: `${c.a1} درجة` },
              { t: 'ar', v: ' والزاوية تحت بحرف U تساوي ' },
              { t: 'math', latex: `${c.a2}^{\\circ}`, spokenAr: `${c.a2} درجة` },
              { t: 'ar', v: '. يبقى قياس الزاوية الوسطى ' },
              { t: 'math', latex: 'm(\\angle AEC)', spokenAr: 'قياس زاوية A E C' },
              { t: 'ar', v: ' كام؟' },
            ]
          : [
              { t: 'ar', v: 'إذا قطع قاطع ' },
              { t: 'en', v: 'Transversal', arGloss: 'قاطع', termKcId: 'term.transversal' },
              { t: 'ar', v: ' مستقيمين متوازيين، وكانت إحدى الزاويتين الداخلتين وفي جهة واحدة (حرف U) تساوي ' },
              { t: 'math', latex: `${c.a1}^{\\circ}`, spokenAr: `${c.a1} درجة` },
              { t: 'ar', v: '، فإن قياس الزاوية الأخرى يساوي كام؟' },
            ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: `${ans}^{\\circ}`, spokenAr: `${ans} درجة` }],
          isCorrect: true,
        },
        {
          id: 'equal-trap',
          label: [{ t: 'math', latex: `${wrongEqual}^{\\circ}`, spokenAr: `${wrongEqual} درجة` }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr: 'خلي بالك! حرف U (Co-interior) مجموعهم 180° مش متساويين — نطرح من 180° الأول.',
        },
        {
          id: 'sub-trap',
          label: [{ t: 'math', latex: `${Math.abs(wrongSub) === ans ? ans - 10 : Math.abs(wrongSub)}^{\\circ}`, spokenAr: `${Math.abs(wrongSub)} درجة` }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'قربتي! افتكري نقسّم الزاوية الوسطى لجزأين: جزء بحرف Z (متساوي) وجزء بحرف U (180° ناقص الزاوية).',
        },
        {
          id: 'calc-trap',
          label: [{ t: 'math', latex: `${wrongDiff}^{\\circ}`, spokenAr: `${wrongDiff} درجة` }],
          isCorrect: false,
          errorCode: 'CALC',
          misconceptionAr: 'راجعي عملية الطرح من 180° والجمع تاني بهدوء.',
        },
      ],
      interventionCardIds: ['u4-l2-c2', 'u4-l2-c2-alt1'],
      spotlightHintAr:
        c.mode === 'beak'
          ? `فوق بحرف Z = ${c.a1}°. تحت بحرف U = 180° − ${c.a2}° = ${180 - c.a2}°. اجمعي الاتنين!`
          : `حرف U يعني زاويتين داخلتين متكاملتين: 180° − ${c.a1}°.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex:
            c.mode === 'beak'
              ? `${c.a1}^{\\circ} + (180^{\\circ} - ${c.a2}^{\\circ}) = ${c.a1}^{\\circ} + ${180 - c.a2}^{\\circ} = ${ans}^{\\circ}`
              : `180^{\\circ} - ${c.a1}^{\\circ} = ${ans}^{\\circ}`,
          spokenAr: `الزاوية المطلوبة تساوي ${ans} درجة`,
        },
      ],
      explanationAr:
        c.mode === 'beak'
          ? `الجزء العلوي بالتبادل (Z) = ${c.a1}°، والسفلي بالتداخل (U) = 180° − ${c.a2}° = ${180 - c.a2}°، فالمجموع = ${ans}°.`
          : `الزاويتان الداخلتان في جهة واحدة من القاطع متكاملتان (180°)، إذن 180° − ${c.a1}° = ${ans}°.`,
    };
  }

  // 13. Geometry: Triangle Interior / Exterior Angles & Triangle Inequality
  if (generatorId === 'gen.geom_triangle_angles') {
    const cases = [
      { ext: 130, int1: 70, mode: 'ext_find_int' as const },
      { ext: 125, int1: 55, mode: 'ext_find_int' as const },
      { ext: 140, int1: 65, mode: 'ext_find_int' as const },
      { ext: 0, int1: 3, int2: 5, mode: 'ineq_max' as const },
      { ext: 0, int1: 4, int2: 7, mode: 'ineq_max' as const },
    ];
    const c = seededPick(cases, seed);

    if (c.mode === 'ext_find_int') {
      const ans = c.ext - c.int1;
      const adjInt = 180 - c.ext;
      return {
        itemId: `gen-tri-ext-${c.ext}-${c.int1}-${seed % 10000}`,
        lessonId: 'u4-l3',
        kcId: 'u4.l3.triangle_angles',
        termKcId: 'term.exterior_angle',
        format: 'mcq',
        difficulty: 0.25,
        sourcePage: 86,
        generatorId,
        prompt: [
          { t: 'ar', v: 'في المثلث ' },
          { t: 'math', latex: '\\triangle ABC', spokenAr: 'المثلث A B C' },
          { t: 'ar', v: '، قياس الـ ' },
          { t: 'en', v: 'Exterior Angle', arGloss: 'الزاوية الخارجة', termKcId: 'term.exterior_angle' },
          { t: 'ar', v: ' عند ' },
          { t: 'math', latex: 'C', spokenAr: 'C' },
          { t: 'ar', v: ' يساوي ' },
          { t: 'math', latex: `${c.ext}^{\\circ}`, spokenAr: `${c.ext} درجة` },
          { t: 'ar', v: '، وقياس ' },
          { t: 'math', latex: `m(\\angle B) = ${c.int1}^{\\circ}`, spokenAr: `زاوية B تساوي ${c.int1} درجة` },
          { t: 'ar', v: '. يبقى ' },
          { t: 'math', latex: 'm(\\angle A)', spokenAr: 'قياس زاوية A' },
          { t: 'ar', v: ' كام؟' },
        ],
        choices: [
          {
            id: 'correct',
            label: [{ t: 'math', latex: `${ans}^{\\circ}`, spokenAr: `${ans} درجة` }],
            isCorrect: true,
          },
          {
            id: 'adj-trap',
            label: [{ t: 'math', latex: `${adjInt === ans ? ans - 10 : adjInt}^{\\circ}`, spokenAr: `${adjInt} درجة` }],
            isCorrect: false,
            errorCode: 'CONCEPT',
            misconceptionAr: `دي زاوية C الداخلة المجاورة (${adjInt}°)! إحنا عايزين زاوية A = الخارجة − B.`,
          },
          {
            id: 'sum-trap',
            label: [{ t: 'math', latex: `${c.ext + c.int1}^{\\circ}`, spokenAr: `${c.ext + c.int1} درجة` }],
            isCorrect: false,
            errorCode: 'PROC',
            misconceptionAr: 'الزاوية الخارجة هي المجموع الكبير! عشان نجيب واحدة من الاتنين الداخلتين بنطرح مش بنجمع.',
          },
          {
            id: 'comp-trap',
            label: [{ t: 'math', latex: `${180 - c.int1}^{\\circ}`, spokenAr: `${180 - c.int1} درجة` }],
            isCorrect: false,
            errorCode: 'CALC',
            misconceptionAr: 'اطرحي زاوية B من الزاوية الخارجة مباشرة: الخارجة = A + B.',
          },
        ],
        interventionCardIds: ['u4-l3-c2', 'u4-l3-c2-alt1'],
        spotlightHintAr: `الزاوية الخارجة = مجموع الزاويتين الداخلتين البعيدتين: ${c.ext}° = m(∠A) + ${c.int1}°.`,
        workedSolutionAr: [
          {
            t: 'math',
            latex: `m(\\angle A) = ${c.ext}^{\\circ} - ${c.int1}^{\\circ} = ${ans}^{\\circ}`,
            spokenAr: `${c.ext} ناقص ${c.int1} يساوي ${ans} درجة`,
          },
        ],
        explanationAr: `لأن الزاوية الخارجة (${c.ext}°) = A + B، إذن m(∠A) = ${c.ext}° − ${c.int1}° = ${ans}°.`,
      };
    }

    const s1 = c.int1;
    const s2 = c.int2 ?? 5;
    const sum = s1 + s2;
    const diff = Math.abs(s2 - s1);
    const maxInt = sum - 1;
    return {
      itemId: `gen-tri-ineq-${s1}-${s2}-${seed % 10000}`,
      lessonId: 'u4-l3',
      kcId: 'u4.l3.triangle_inequality',
      termKcId: 'term.triangle_inequality',
      format: 'mcq',
      difficulty: 0.3,
      sourcePage: 88,
      generatorId,
      prompt: [
        { t: 'ar', v: 'إذا كان طولا ضلعين في مثلث هما ' },
        { t: 'num', v: String(s1), unit: 'cm' },
        { t: 'ar', v: ' و ' },
        { t: 'num', v: String(s2), unit: 'cm' },
        { t: 'ar', v: '، فما أكبر عدد صحيح يمكن أن يمثل طول الضلع الثالث حسب ' },
        { t: 'en', v: 'Triangle Inequality', arGloss: 'متباينة المثلث', termKcId: 'term.triangle_inequality' },
        { t: 'ar', v: '؟' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'num', v: String(maxInt), unit: 'cm' }],
          isCorrect: true,
        },
        {
          id: 'sum-trap',
          label: [{ t: 'num', v: String(sum), unit: 'cm' }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr: `فخ مشهور! الضلع الثالث لازم يكون أصغر من المجموع (${sum}) تماماً — لو ساواه المثلث ينطبق على خط مستقيم!`,
        },
        {
          id: 'diff-trap',
          label: [{ t: 'num', v: String(diff), unit: 'cm' }],
          isCorrect: false,
          errorCode: 'CONCEPT',
          misconceptionAr: `الضلع الثالث لازم يكون أكبر من الفرق (${diff}) وأصغر من المجموع (${sum}).`,
        },
        {
          id: 'sum-plus',
          label: [{ t: 'num', v: String(sum + 1), unit: 'cm' }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'أكبر من مجموع الضلعين مستحيل يقفّل مثلث!',
        },
      ],
      interventionCardIds: ['u4-l3-c3', 'u4-l3-c3-alt1'],
      spotlightHintAr: `الضلع الثالث محصور بين الفرق والمجموع: ${diff} < الضلع الثالث < ${sum}. أكبر عدد صحيح أصغر من ${sum} هو ${maxInt}.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `${diff} < c < ${sum} \\implies \\text{Largest integer} = ${maxInt}\\text{ cm}`,
          spokenAr: `الضلع الثالث بين ${diff} و ${sum} إذن أكبر عدد صحيح هو ${maxInt}`,
        },
      ],
      explanationAr: `حسب متباينة المثلث: ${diff} < الضلع الثالث < ${sum}، إذن أكبر عدد صحيح هو ${maxInt} cm.`,
    };
  }

  // 14. Geometry: Regular Polygon Interior Angle & Number of Sides
  if (generatorId === 'gen.geom_polygon_angles') {
    const cases = [
      { n: 5, name: 'Regular Pentagon', mode: 'interior' as const },
      { n: 6, name: 'Regular Hexagon', mode: 'interior' as const },
      { n: 8, name: 'Regular Octagon', mode: 'interior' as const },
      { n: 10, name: 'Regular Decagon', mode: 'sides_from_int' as const },
      { n: 12, name: 'Regular 12-gon', mode: 'sides_from_int' as const },
    ];
    const c = seededPick(cases, seed);
    const sumAngles = (c.n - 2) * 180;
    const eachInt = sumAngles / c.n;
    const eachExt = 360 / c.n;

    if (c.mode === 'sides_from_int') {
      return {
        itemId: `gen-poly-n-${c.n}-${seed % 10000}`,
        lessonId: 'u4-l5',
        kcId: 'u4.l5.polygon_angles',
        termKcId: 'term.regular_polygon',
        format: 'problem',
        difficulty: 0.3,
        sourcePage: 101,
        generatorId,
        prompt: [
          { t: 'ar', v: 'لو قياس كل زاوية داخلة في ' },
          { t: 'en', v: 'Regular Polygon', arGloss: 'مضلع منتظم', termKcId: 'term.regular_polygon' },
          { t: 'ar', v: ' بيساوي ' },
          { t: 'math', latex: `${eachInt}^{\\circ}`, spokenAr: `${eachInt} درجة` },
          { t: 'ar', v: '، احسبي عدد أضلاعه ' },
          { t: 'math', latex: 'n', spokenAr: 'n' },
          { t: 'ar', v: ' باستخدام الزاوية الخارجة.' },
        ],
        problemSteps: [
          {
            stepId: 'ext',
            labelAr: `الزاوية الخارجة (180° − ${eachInt}°)`,
            labelEn: 'Exterior angle =',
            expectedExpr: String(eachExt),
            numericAnswer: eachExt,
            tolerance: 0.01,
            unit: '°',
            hintAr: `الزاوية الخارجة = 180° − ${eachInt}°`,
          },
          {
            stepId: 'sides',
            labelAr: `عدد الأضلاع (360° ÷ ${eachExt}°)`,
            labelEn: 'Number of sides (n) =',
            expectedExpr: String(c.n),
            numericAnswer: c.n,
            tolerance: 0.01,
            hintAr: `اقسمي 360° على الزاوية الخارجة (${eachExt}°) يطلع عدد الأضلاع.`,
          },
        ],
        interventionCardIds: ['u4-l5-c2', 'u4-l5-c2-alt1'],
        spotlightHintAr: `الطريقة السريعة: هاتي الزاوية الخارجة = 180° − ${eachInt}° = ${eachExt}°، وبعدين n = 360° ÷ ${eachExt}° = ${c.n}.`,
        workedSolutionAr: [
          {
            t: 'math',
            latex: `\\text{Ext} = 180^{\\circ} - ${eachInt}^{\\circ} = ${eachExt}^{\\circ} \\implies n = \\frac{360^{\\circ}}{${eachExt}^{\\circ}} = ${c.n}`,
            spokenAr: `الزاوية الخارجة ${eachExt} درجة إذن عدد الأضلاع ${c.n}`,
          },
        ],
        explanationAr: `الزاوية الخارجة = 180° − ${eachInt}° = ${eachExt}°، وعدد الأضلاع n = 360° ÷ ${eachExt}° = ${c.n} أضلاع.`,
      };
    }

    return {
      itemId: `gen-poly-int-${c.n}-${seed % 10000}`,
      lessonId: 'u4-l5',
      kcId: 'u4.l5.polygon_angles',
      termKcId: 'term.regular_polygon',
      format: 'mcq',
      difficulty: 0.25,
      sourcePage: 100,
      generatorId,
      prompt: [
        { t: 'ar', v: 'ما قياس كل زاوية داخلة في الـ ' },
        { t: 'en', v: c.name, arGloss: `مضلع منتظم من ${c.n} أضلاع`, termKcId: 'term.regular_polygon' },
        { t: 'ar', v: '؟' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: `${eachInt}^{\\circ}`, spokenAr: `${eachInt} درجة` }],
          isCorrect: true,
        },
        {
          id: 'ext-trap',
          label: [{ t: 'math', latex: `${eachExt}^{\\circ}`, spokenAr: `${eachExt} درجة` }],
          isCorrect: false,
          errorCode: 'TERM',
          misconceptionAr: `دي الزاوية الخارجة (360° ÷ ${c.n})! إحنا عايزين الزاوية الداخلة.`,
        },
        {
          id: 'sum-trap',
          label: [{ t: 'math', latex: `${sumAngles}^{\\circ}`, spokenAr: `${sumAngles} درجة` }],
          isCorrect: false,
          errorCode: 'INCOMPLETE',
          misconceptionAr: `ده مجموع كل الزوايا (${sumAngles}°)! لسه لازم نقسم على ${c.n} عشان نجيب الزاوية الواحدة.`,
        },
        {
          id: 'off-trap',
          label: [{ t: 'math', latex: `${eachInt - 15}^{\\circ}`, spokenAr: `${eachInt - 15} درجة` }],
          isCorrect: false,
          errorCode: 'CALC',
          misconceptionAr: `القانون: ((n − 2) × 180°) ÷ n = ((${c.n} − 2) × 180°) ÷ ${c.n}.`,
        },
      ],
      interventionCardIds: ['u4-l5-c2', 'u4-l5-c2-alt1'],
      spotlightHintAr: `عوضي في القانون: ((n − 2) × 180°) ÷ n = (${c.n - 2} × 180°) ÷ ${c.n}.`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `\\frac{(${c.n}-2) \\times 180^{\\circ}}{${c.n}} = \\frac{${sumAngles}^{\\circ}}{${c.n}} = ${eachInt}^{\\circ}`,
          spokenAr: `قياس الزاوية الداخلة يساوي ${eachInt} درجة`,
        },
      ],
      explanationAr: `مجموع الزوايا = (${c.n} − 2) × 180° = ${sumAngles}°، نقسم على ${c.n} تطلع الزاوية الواحدة = ${eachInt}°.`,
    };
  }

  // 15. Geometry: Coordinate Plane Midpoint & Axis Projections
  if (generatorId === 'gen.geom_coordinates') {
    const cases = [
      { x1: 1, y1: 4, x2: 5, y2: -2 },  // M(3, 1)
      { x1: -2, y1: 6, x2: 4, y2: 2 },  // M(1, 4)
      { x1: 3, y1: -5, x2: 7, y2: 1 },  // M(5, -2)
      { x1: -4, y1: -2, x2: 2, y2: 6 }, // M(-1, 2)
    ];
    const c = seededPick(cases, seed);
    const mx = (c.x1 + c.x2) / 2;
    const my = (c.y1 + c.y2) / 2;
    const wrongSubX = (c.x2 - c.x1) / 2;
    const wrongSubY = (c.y2 - c.y1) / 2;

    return {
      itemId: `gen-coord-mid-${c.x1}-${c.y1}-${seed % 10000}`,
      lessonId: 'u4-l6',
      kcId: 'u4.l6.midpoint_fourth_vertex',
      termKcId: 'term.midpoint',
      format: 'mcq',
      difficulty: 0.25,
      sourcePage: 108,
      generatorId,
      prompt: [
        { t: 'ar', v: 'احسبي إحداثيي نقطة المنتصف ' },
        { t: 'en', v: 'Midpoint', arGloss: 'نقطة المنتصف', termKcId: 'term.midpoint' },
        { t: 'ar', v: ' للقطعة المستقيمة ' },
        { t: 'math', latex: '\\overline{AB}', spokenAr: 'القطعة A B' },
        { t: 'ar', v: ' حيث ' },
        { t: 'math', latex: `A(${c.x1}, ${c.y1}),\\; B(${c.x2}, ${c.y2})`, spokenAr: `A تساوي ${c.x1} و ${c.y1} و B تساوي ${c.x2} و ${c.y2}` },
        { t: 'ar', v: ':' },
      ],
      choices: [
        {
          id: 'correct',
          label: [{ t: 'math', latex: `(${mx}, ${my})`, spokenAr: `${mx} و ${my}` }],
          isCorrect: true,
        },
        {
          id: 'no-div2',
          label: [{ t: 'math', latex: `(${c.x1 + c.x2}, ${c.y1 + c.y2})`, spokenAr: `${c.x1 + c.x2} و ${c.y1 + c.y2}` }],
          isCorrect: false,
          errorCode: 'INCOMPLETE',
          misconceptionAr: 'جمعتِ صح بس نسيتي تقسمي على 2! المنتصف هو متوسط الإحداثيات.',
        },
        {
          id: 'sub-trap',
          label: [{ t: 'math', latex: `(${wrongSubX}, ${wrongSubY})`, spokenAr: `${wrongSubX} و ${wrongSubY}` }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'في قانون المنتصف بنجمع الإحداثيات مش بنطرحها: (x₁ + x₂) ÷ 2 و (y₁ + y₂) ÷ 2.',
        },
        {
          id: 'swap-trap',
          label: [{ t: 'math', latex: `(${my}, ${mx})`, spokenAr: `${my} و ${mx}` }],
          isCorrect: false,
          errorCode: 'PROC',
          misconceptionAr: 'خلي بالك من الترتيب! الإحداثي السيني (x) بيتكتب الأول وبعدين الصادي (y).',
        },
      ],
      interventionCardIds: ['u4-l6-c3', 'u4-l6-c3-alt1'],
      spotlightHintAr: `اجمعي الـ x مع الـ x واقسمي على 2، واجمعي الـ y مع الـ y واقسمي على 2!`,
      workedSolutionAr: [
        {
          t: 'math',
          latex: `M = \\left(\\frac{${c.x1}+${c.x2}}{2},\\; \\frac{${c.y1}+(${c.y2})}{2}\\right) = (${mx}, ${my})`,
          spokenAr: `نقطة المنتصف هي ${mx} و ${my}`,
        },
      ],
      explanationAr: `نقطة المنتصف = ((${c.x1} + ${c.x2})/2 , (${c.y1} + ${c.y2})/2) = (${mx}, ${my}).`,
    };
  }

  // 7. Linear Equations (ax + b = c in Z / Q)
  const eqCases = [
    { a: 2, b: 7, c: 3 },    // x = -2
    { a: 2, b: -5, c: -17 }, // x = -6
    { a: 3, b: 1, c: 7 },    // x = 2
    { a: 4, b: -3, c: 13 },  // x = 4
    { a: 5, b: 4, c: -11 },  // x = -3
  ];
  const eq = seededPick(eqCases, seed);
  const rhsStep = eq.c - eq.b;
  const xSol = rhsStep / eq.a;
  const bStr = eq.b >= 0 ? `+ ${eq.b}` : `- ${Math.abs(eq.b)}`;

  return {
    itemId: `gen-eq-${eq.a}-${eq.b}-${eq.c}-${seed % 10000}`,
    lessonId: 'u2-l2',
    kcId: 'u2.l2.solve_linear_eq',
    termKcId: 'term.linear_equation',
    prereqKcId: 'found.signed_integers',
    format: 'problem',
    difficulty: 0.3,
    sourcePage: 41,
    generatorId: 'gen.linear_equation',
    prompt: [
      { t: 'ar', v: 'حلّي الـ ' },
      { t: 'en', v: 'Linear Equation', arGloss: 'المعادلة الخطية', termKcId: 'term.linear_equation' },
      { t: 'ar', v: ' دي في مجموعة الأعداد الصحيحة ' },
      { t: 'math', latex: '\\mathbb{Z}', spokenAr: 'زيد' },
      { t: 'ar', v: ': ' },
      { t: 'math', latex: `${eq.a}x ${bStr} = ${eq.c}`, spokenAr: `${eq.a} إكس ${eq.b >= 0 ? 'زائد' : 'ناقص'} ${Math.abs(eq.b)} يساوي ${eq.c}` },
    ],
    problemSteps: [
      {
        stepId: 'isolate',
        labelAr: `قيمة ${eq.a}x`,
        labelEn: `${eq.a}x =`,
        expectedExpr: String(rhsStep),
        numericAnswer: rhsStep,
        tolerance: 0.01,
        hintAr: `انقلي ${eq.b} الناحية التانية بعكس الإشارة: ${eq.c} ${eq.b >= 0 ? '-' : '+'} ${Math.abs(eq.b)}`,
      },
      {
        stepId: 'res',
        labelAr: 'قيمة x',
        labelEn: 'x =',
        expectedExpr: String(xSol),
        numericAnswer: xSol,
        tolerance: 0.01,
        hintAr: `اقسمي الطرفين على ${eq.a}: ${rhsStep} ÷ ${eq.a}`,
      },
    ],
    interventionCardIds: ['u2-l2-c3', 'u2-l2-c3-alt1'],
    spotlightHintAr: `انقلي العدد الثابت بعكس إشارته الأول، وبعدين اقسمي على معامل x (${eq.a}).`,
    workedSolutionAr: [
      {
        t: 'math',
        latex: `${eq.a}x = ${eq.c} ${eq.b >= 0 ? '-' : '+'} ${Math.abs(eq.b)} = ${rhsStep} \\implies x = \\frac{${rhsStep}}{${eq.a}} = ${xSol}`,
        spokenAr: `${eq.a} إكس يساوي ${rhsStep} إذن إكس تساوي ${xSol}`,
      },
    ],
    explanationAr: `ننقل ${eq.b} بعكس إشارته يبقى ${eq.a}x = ${rhsStep}، نقسم على ${eq.a} تطلع x = ${xSol} ومجموعة الحل {${xSol}}.`,
  };
}
