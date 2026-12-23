/**
 * Project Cinderella v2.1 — Color-Coded Annotated Visual Whiteboards Metadata
 * All 16 Prep 1 Term 1 Math lessons (MOE 2026-2027 Official Language Schools).
 *
 * Every walkthroughScriptAr follows:
 * - Warm feminine Cairo Egyptian Arabic (Nora addressing Cinderella)
 * - ZERO MSA (فصحى) and ZERO harsh word "غلط"
 * - Mandatory Egyptian Language-School Bilingual Bridging:
 *   every Arabic math concept immediately paired with its exact English exam term.
 */

export interface MathWhiteboardMeta {
  lessonId: string;
  unitNum: number;
  titleEn: string;
  subtitleEn: string;
  walkthroughScriptAr: string;
  keyTermsEn: string[];
}

export const MATH_WHITEBOARD_META: Record<string, MathWhiteboardMeta> = {
  'u1-l1': {
    lessonId: 'u1-l1',
    unitNum: 1,
    titleEn: 'Proportion & Cross Multiplication',
    subtitleEn: 'Lesson 1-1 Exam Whiteboard',
    keyTermsEn: ['Ratio', 'Proportion', 'Extremes', 'Means', 'Cross Multiplication', 'Origin (0, 0)'],
    walkthroughScriptAr:
      'بصي يا سندريلا على السبورة الملونة بتاعة درس التناسب — الـ Proportion! ' +
      'خلينا نمشي معاها لون بلون زي المدرس الشاطر. ' +
      'أول حاجة في المربع الأزرق السماوي بتاع الخطوات، عندك كسرين قد بعض: a over b equals c over d. ' +
      'الطرفين — الـ Extremes — هما a و d، والوسطين — الـ Means — هما b و c. ' +
      'السهم الأزرق بيقولك اعملي مقص — Cross Multiplication: اضربي a times d وساويها بـ b times c. ' +
      'طيب لو في مجهول x في التناسب زي 12 over 16 equals 21 over x؟ ' +
      'في المربع الأخضر بتاع القاعدة الثابتة، اللي قدام الـ x في المقص هو دايماً اللي بينزل تحت في المقام — الـ Denominator — والاتنين التانيين بيتضربوا فوق في البسط — الـ Numerator. ' +
      'يعني x equals 16 times 21 over 12، تطلع 28 على طول! ' +
      'ودلوقتي بصي على المربع الكهرماني بتاع التنبيه في الجنب: لما يجيلك رسم بياني — Graph — عشان تقولي إنه تناسب — Proportional — لازم شرطين مع بعض: خط مستقيم — Straight Line — وكمان يعدّي على نقطة الأصل — Origin (0, 0). ' +
      'وآخر حاجة المربع الأحمر بتاع فخ الامتحان: أوعي تجمعي أو تضربي أفقياً بدل المقص، وأوعي تنسي إن الخط المستقيم اللي مش بيعدّي على نقطة الأصل (0, 0) يبقى مش تناسب — Not Proportional!',
  },
  'u1-l2': {
    lessonId: 'u1-l2',
    unitNum: 1,
    titleEn: 'Scale Drawing, Sharing & Percent',
    subtitleEn: 'Lesson 1-2 Exam Whiteboard',
    keyTermsEn: ['Scale Drawing', 'Minimization', 'Magnification', 'Proportional Division', 'Discount', 'Tax'],
    walkthroughScriptAr:
      'تعالي يا سندريلا نشوف السبورة الملونة لدرس تطبيقات النسبة والتناسب — Applications of Ratio and Proportion. ' +
      'السبورة مقسمالك التلت قوانين الكبار اللي بيجوا في الامتحان. ' +
      'أول صندوق أخضر هو مقياس الرسم — الـ Scale Drawing: الطول في الرسم — Length in Drawing — على الطول الحقيقي — Real Length. ' +
      'خدي بالك من التنبيه الكهرماني اللي جنبه: قبل ما تحسبي مقياس الرسم لازم توحّدي الوحدات — Same Units! ' +
      'لو عندك كيلومتر — km — اضربي في 100,000 عشان يتحول لسنتيمتر — cm — ولو متر — m — اضربي في 100. ' +
      'ولو المقياس أصغر من 1 يبقى تصغير — Minimization — زي الخرايط، ولو أكبر من 1 يبقى تكبير — Magnification — زي صورة حشرة تحت الميكروسكوب. ' +
      'تاني صندوق أزرق هو التقسيم التناسبي — الـ Proportional Division: لو بنقسم مبلغ بنسبة 3 to 5، أول خطوة بنجمع الأجزاء — Sum of Parts = 3 + 5 = 8 — وبعدين نجيب قيمة الجزء الواحد — Value of One Part = Total divided by 8 — وبعدين نضرب في كل نسبة. ' +
      'تالت جزء بتاع النسبة المئوية — الـ Percentage: في الخصم — الـ Discount — بنطرح من 100%، وفي الضريبة أو المكسب — Tax or Profit — بنجمع على 100%. ' +
      'وفخ الامتحان الأحمر: لو ادّاكِ السعر بعد الخصم 15% وطلب السعر الأصلي — Original Price — أوعي تضربي في 15%! السعر المدفوع يمثّل 85%، فتعملي مقص مع 100%!',
  },
  'u1-l3': {
    lessonId: 'u1-l3',
    unitNum: 1,
    titleEn: 'Sets, Subsets, Union & Intersection',
    subtitleEn: 'Lesson 1-3 Exam Whiteboard',
    keyTermsEn: ['Element', 'Belongs to ∈', 'Subset ⊂', 'Union ∪', 'Intersection ∩', 'Empty Set ∅'],
    walkthroughScriptAr:
      'بصي يا سندريلا على سبورة درس المجموعات والعمليات عليها — Sets and Their Operations. ' +
      'أكتر حاجة بتلخبط الطلبة في الامتحان محطوطة قدامك بالألوان عشان عمرك ما تتلخبطي فيها تاني! ' +
      'في المربع الكهرماني فوق، فرق حاسم بين رمزين: لو الحاجة عنصر لوحده من غير أقواس مجموعة — Element — بنستخدم ينتمي أو لا ينتمي: belongs to ∈ أو does not belong to ∉. ' +
      'أما لو في أقواس مجموعة { } — Set — بنستخدم جزئية أو ليست جزئية: subset ⊂ أو not a subset ⊄. ' +
      'بصي في المربع الأزرق على دوائر فن — Venn Diagram: الاتحاد — الـ Union ∪ — زي الطبق المفتوح لفوق، بيلم كل العناصر اللي في A أو B من غير تكرار — No Repetition. ' +
      'أما التقاطع — الـ Intersection ∩ — زي الكوبري المقلوب، بياخد العناصر المشتركة بس — Common Elements Only. ' +
      'ولو مفيش ولا عنصر مشترك، بنسميهم مجموعتين متباعدتين — Disjoint Sets — وتقاطعهم يساوي المجموعة الخالية — Empty Set ∅. ' +
      'وفي المربع الأخضر تحت: قانون عدد المجموعات الجزئية — Number of Subsets — يساوي 2 to the power n، يعني لو المجموعة فيها 3 عناصر يبقى 2 cubed = 8 subsets، ومنها دايماً ∅ والمجموعة نفسها. ' +
      'والفخ الأحمر: أوعي تكتبي ∅ جوه أقواس {∅} لأن {∅} مش فاضية، فيها عنصر واحد!',
  },
  'u1-l4': {
    lessonId: 'u1-l4',
    unitNum: 1,
    titleEn: 'Integers & Sign Rules Grid',
    subtitleEn: 'Lesson 1-4 Exam Whiteboard',
    keyTermsEn: ['Integers Z', 'Absolute Value |x|', 'Same Signs', 'Different Signs', 'Additive Inverse'],
    walkthroughScriptAr:
      'تعالي يا سندريلا نشوف سبورة الأعداد الصحيحة — Operations on Integers — اللي هتخلي قواعد الإشارات في جيبك. ' +
      'السبورة مقسمة نصين واضحين جداً: نص للجمع والطرح — Addition and Subtraction — ونص للضرب والقسمة — Multiplication and Division. ' +
      'في المربع الأزرق على الشمال للجمع: لو الإشارتين شبه بعض — Same Signs — بنجمع الأرقام وننزل نفس الإشارة؛ يعني -4 + (-5) = -9. ' +
      'أما لو الإشارتين مختلفين — Different Signs — بنطرح القيم المطلقة — Absolute Values — وناخد إشارة الرقم الأكبر في القيمة المطلقة؛ يعني -13 + 7 = -6. ' +
      'وفي التنبيه الكهرماني للطرح: لما تلاقي سالب ورا سالب — Double Negative زي a - (-b) — بيتحولوا فوراً لموجب a + b! ' +
      'ودلوقتي بصي على المربع الأخضر للضرب والقسمة — Multiply and Divide: القاعدة الذهبية بسيطة جداً — شبه بعض يدّوا موجب (Positive times Positive = Positive و Negative times Negative = Positive)، ومختلفين يدّوا سالب (Positive times Negative = Negative). ' +
      'والمربع الأحمر بتاع فخ الامتحان: أوعي تخلطي بين الجمع والضرب! في الجمع -3 + (-3) يساوي -6 مش +6، أما في الضرب (-3) times (-3) هو اللي يساوي +9! وكمان القيمة المطلقة — Absolute Value |x| — دايماً أكبر من أو تساوي صفر ومستحيل تطلع سالب.',
  },
  'u1-l5': {
    lessonId: 'u1-l5',
    unitNum: 1,
    titleEn: 'Rational Numbers (Q) Operations',
    subtitleEn: 'Lesson 1-5 Exam Whiteboard',
    keyTermsEn: ['Rational Number Q', 'Common Denominator', 'Keep Change Flip', 'Multiplicative Inverse', 'Zero Trap'],
    walkthroughScriptAr:
      'بصي يا سندريلا على سبورة الأعداد النسبية — Operations on Rational Numbers (Q). ' +
      'أي عدد نقدر نكتبه في صورة كسر a over b بحيث المقام — الـ Denominator — b لا يساوي صفر اسمه عدد نسبي — Rational Number. ' +
      'السبورة بتوريكي إن الجمع والطرح ليهم طريق، والضرب والقسمة ليهم طريق تاني خالص. ' +
      'في المربع الأزرق بتاع الجمع والطرح — Add & Subtract: لازم توحّدي المقامات الأول — Common Denominator — وبعدين تجمعي أو تطرحي البسط — Numerators — بس، وتسيبي المقام زي ما هو! ' +
      'أما في المربع الأخضر بتاع الضرب — Multiply: مفيش توحيد مقامات! اضربي بسط في بسط ومقام في مقام، واختصري — Simplify — قبل الضرب لو ينفع. ' +
      'وفي القسمة — Divide — امشي على قاعدة السهم الأزرق السحرية: Keep, Change, Flip! ' +
      'سيبي الكسر الأول زي ما هو، حولي القسمة لضرب، واقلبي الكسر التاني — يعني هاتي المعكوس الضربي — الـ Multiplicative Inverse (Reciprocal). ' +
      'وفي التنبيه الكهرماني: المعكوس الجمعي — Additive Inverse — بيغير الإشارة بس، أما المعكوس الضربي — Multiplicative Inverse — بيقلب الكسر ويسيب الإشارة زي ما هي. ' +
      'والفخ الأحمر في الامتحان: الصفر — Zero — ملوش معكوس ضربي أبداً لأن القسمة على صفر غير معرّفة — Undefined!',
  },
  'u2-l1': {
    lessonId: 'u2-l1',
    unitNum: 2,
    titleEn: 'Algebraic Expressions & Like Terms',
    subtitleEn: 'Lesson 2-1 Exam Whiteboard',
    keyTermsEn: ['Coefficient', 'Variable', 'Constant', 'Like Terms', 'Distributive Property', 'Subtract From'],
    walkthroughScriptAr:
      'تعالي يا سندريلا على سبورة الجبر الأولى: المقادير الجبرية والحدود المتشابهة — Mathematical Expressions and Like Terms. ' +
      'أول صندوق أزرق بيفكّكلك شكل الحد الجبري — Algebraic Term — زي 5x: الرقم 5 اللي لازق في الحرف اسمه المعامل — الـ Coefficient — والحرف x اسمه المتغير — الـ Variable — والرقم اللي لوحده من غير حرف زي +7 اسمه الحد المطلق — الـ Constant Term. ' +
      'في المربع الأخضر بتاع القاعدة الثابتة: إمتى بنسمي حدّين متشابهين — Like Terms؟ لما يكون ليهم نفس الرمز ونفس الأس بالظبط — Same Variable and Same Power! ' +
      'وقتها بنجمع أو نطرح المعاملات — Coefficients — بس، والرمز يفضل زي ما هو؛ يعني 3x + 4x = 7x، أوعي تغيري الأس! ' +
      'وبصي على السهم الأزرق بتاع خاصية التوزيع — Distributive Property: لما يكون في رقم برّه القوس زي 3(2x - 5) لازم يسلّم ويضرب في كل حد جوه القوس، فيطلع 6x - 15. ' +
      'والتنبيه الكهرماني المهم جداً في الامتحان: لما يقولك اطرح A من B — Subtract A from B — اللي بعد كلمة from هو اللي يتكتب الأول: B - A! ' +
      'والفخ الأحمر: أوعي تجمعي 3x + 5 وتقولي 8x، دول حدود غير متشابهة — Unlike Terms — مبيتجمعوش أبداً، وأوعي تنسي توزعّي إشارة السالب اللي قبل القوس على كل الحدود اللي جواه!',
  },
  'u2-l2': {
    lessonId: 'u2-l2',
    unitNum: 2,
    titleEn: 'Solving Linear Equations Step-by-Step',
    subtitleEn: 'Lesson 2-2 Exam Whiteboard',
    keyTermsEn: ['Linear Equation', 'Inverse Operation', 'Substitution Set', 'Solution Set S.S.', 'Empty Set ∅'],
    walkthroughScriptAr:
      'بصي يا سندريلا على سبورة حل المعادلات الخطية — Linear Equations. ' +
      'تخيلي المعادلة زي الميزان الكفّتين — Balance Scale — اللي تعمليه في الكفة الشمال لازم تعمليه بالظبط في الكفة اليمين! ' +
      'امشي مع السهم الأزرق في 3 خطوات ثابتة لحل أي معادلة زي 3x + 5 = 17: ' +
      'الخطوة الأولى: تخلّصي من الرقم المجموع أو المطروح جنب الـ x بالعملية العكسية — Inverse Operation — يعني +5 تروح الناحية التانية -5، يبقى 3x = 12. ' +
      'الخطوة التانية: تخلّصي من المعامل — الـ Coefficient — المضروب في الـ x بالقسمة عليه في الطرفين، يبقى x = 12 divided by 3 = 4. ' +
      'الخطوة التالتة في المربع الأخضر: اتأكدي بالتعويض — Check by Substitution — 3 times 4 + 5 = 17، صح ١٠٠٪! ' +
      'ودلوقتي بصي كويس أوي على المربع الكهرماني بتاع مجموعة التعويض — Substitution Set — لأن ده أكتر سؤال ذكي في الامتحان: ' +
      'بعد ما تجيبي قيمة x، لازم تسألي نفسك: هل الرقم ده موجود في المجموعة المطلوبة؟ ' +
      'يعني لو x = -2 والسؤال طالب الحل في الأعداد الطبيعية N (Natural Numbers)؟ ساعتها مجموعة الحل — Solution Set S.S. — تبقى المجموعة الخالية ∅! ' +
      'لكن لو طالب في الأعداد الصحيحة Z أو النسبية Q، ساعتها S.S. = {-2}. ' +
      'والفخ الأحمر: أوعي تنسي أقواس المجموعة { } لما تكتبي Solution Set!',
  },
  'u3-l1': {
    lessonId: 'u3-l1',
    unitNum: 3,
    titleEn: 'Organizing Data: Charts, Stem-Leaf & Box Plot',
    subtitleEn: 'Lesson 3-1 Exam Whiteboard',
    keyTermsEn: ['Statistical Question', 'Stem-and-Leaf Plot', 'Box Plot', 'Quartiles Q1 Q2 Q3', 'Misleading Graph'],
    walkthroughScriptAr:
      'تعالي يا سندريلا نبص على سبورة الإحصاء الأولى: تنظيم البيانات — Organizing Data. ' +
      'أول صندوق أزرق فوق بيفكّرك بالفرق بين السؤال الإحصائي — Statistical Question — والغير إحصائي: السؤال الإحصائي إجاباته بتتغير من شخص للتاني — Has Variability — زي أطوال طلاب الفصل، أما لو ليه إجابة واحدة ثابتة زي عدد أيام الأسبوع يبقى Non-Statistical. ' +
      'في النص عندك أهم رسمتين في الوحدة في المربع الأخضر: ' +
      'أول رسمة: مخطط الساق والأوراق — الـ Stem-and-Leaf Plot — الساق (Stem) هي العشرات على الشمال، والأوراق (Leaves) هي الآحاد مرتبة تصاعدي على اليمين، ولازم نقرأ المفتاح — الـ Key — زي 2 | 5 = 25. ' +
      'تاني رسمة: مخطط الصندوق — الـ Box Plot — بيعتمد على 5 أرقام سحرية — Five-Number Summary: أصغر قيمة Min، الربع الأول Q1، الوسيط Median (Q2)، الربع الثالث Q3، وأكبر قيمة Max. ' +
      'والمربع الكهرماني بيقولك: المدى — الـ Range = Max - Min — والمدى الربيعي — Interquartile Range (IQR) = Q3 - Q1. ' +
      'والمربع الأحمر بتاع فخ الامتحان: إمتى الرسم البياني يبقى مضلّل — Misleading Graph؟ لو المحور الرأسي — Vertical Axis — مبدأش من الصفر (Truncated Axis) أو المسافات مش متساوية، فبيكبر الفرق الصغير ويخدع العين!',
  },
  'u3-l2': {
    lessonId: 'u3-l2',
    unitNum: 3,
    titleEn: 'Arithmetic Mean, Frequency Table & Outliers',
    subtitleEn: 'Lesson 3-2 Exam Whiteboard',
    keyTermsEn: ['Arithmetic Mean x̄', 'Sum of Values', 'Frequency Table', 'Outlier', 'Median'],
    walkthroughScriptAr:
      'بصي يا سندريلا على سبورة الوسط الحسابي — Arithmetic Mean (x̄). ' +
      'القاعدة الأساسية في المربع الأخضر سهلة وواضحة: الوسط الحسابي — Arithmetic Mean x̄ — يساوي مجموع القيم — Sum of Values — على عددها — Number of Values. ' +
      'وجنبها على طول المثلث السحري بتاع الخطوة الزرقا: لو ادّاكِ الوسط الحسابي والعدد وطلب مجموع القيم — Total Sum — اضربي Mean times Count! ' +
      'يعني لو 5 أرقام متوسطهم 12، يبقى مجموعهم 5 times 12 = 60، ومنها تجيبي أي رقم ناقص x بسهولة! ' +
      'وفي الجزء التاني الأزرق بتاع الجدول التكراري — Frequency Table: لو القيمة x بتتكرر f مرة، بنعمل عمود جديد نضرب فيه x times f، وبعدين نقسم مجموع (x times f) على مجموع التكرارات — Sum of Frequencies ∑f — مش على عدد الصفوف! ' +
      'وبصي على المربع الكهرماني بتاع القيمة المتطرفة — الـ Outlier: القيمة المتطرفة رقم بعيد أوي عن باقي الأرقام، ودي بتشد الوسط الحسابي — Mean — ناحيتها بقوة! ' +
      'علشان كده لما يكون في Outlier، الوسيط — الـ Median — بيبقى أدق في وصف البيانات. ' +
      'والفخ الأحمر في الامتحان: أوعي في جدول التكرارات تقسمي على عدد الأعمدة بدل ما تقسمي على مجموع الـ Frequency ∑f!',
  },
  'u3-l3': {
    lessonId: 'u3-l3',
    unitNum: 3,
    titleEn: 'Pie Charts & Central Angles (360°)',
    subtitleEn: 'Lesson 3-3 Exam Whiteboard',
    keyTermsEn: ['Pie Chart', 'Circular Sector', 'Central Angle', '360° Full Circle', 'Percentage %'],
    walkthroughScriptAr:
      'تعالي يا سندريلا نشوف سبورة القطاعات الدائرية — Pie Charts — اللي هي أسهل درجة مضمونة في الامتحان! ' +
      'كل الدائرة الكاملة — Full Circle — مجموع زواياها المركزية — Central Angles — يساوي 360 degrees، ومجموع نسبها المئوية — Percentages — يساوي 100%. ' +
      'في المربع الأخضر عندك القانونين الذهبيين لحساب الزاوية المركزية — Central Angle — لأي قطاع: ' +
      'لو عندك أرقام أو تكرارات: الزاوية تساوي الجزء على الكل في 360 — (Part / Total) times 360°. ' +
      'ولو عندك نسبة مئوية جاهزة زي 25%: اضربي النسبة في 360 — (Percent / 100) times 360° — يعني 25% of 360° = 90°. ' +
      'وفي المربع الأزرق حفظ سريع بيسرّعلك الحل في الامتحان: النص 50% يعني 180°، الربع 25% يعني 90°، التلت 1/3 يعني 120°، والتمن 12.5% يعني 45°. ' +
      'وفي المربع الكهرماني: لو السؤال مشي بالعكس وادّاكِ الزاوية المركزية مثلاً 72° وطلب النسبة المئوية؟ اقسمي 72 over 360 واضربي في 100% تطلع 20%! ' +
      'والفخ الأحمر في الامتحان: بعد ما تحسبي كل الزوايا المركزية في الجدول، لازم تجمعيهم كلهم وتلاقي المجموع 360° بالظبط؛ لو طلع رقم تاني ارجعي راجعي حسبتك فوراً!',
  },
  'u4-l1': {
    lessonId: 'u4-l1',
    unitNum: 4,
    titleEn: 'Types of Angles & Angle Relations',
    subtitleEn: 'Lesson 4-1 Exam Whiteboard',
    keyTermsEn: ['Acute / Right / Obtuse', 'Reflex Angle', 'Complementary 90°', 'Supplementary 180°', 'Vertically Opposite', 'Accumulative 360°'],
    walkthroughScriptAr:
      'بصي يا سندريلا على سبورة الهندسة الأولى: أنواع الزوايا والعلاقات بينها — Types of Angles and Angle Relations. ' +
      'فوق في الشريط الأزرق عندنا الـ 6 أنواع بالترتيب: Zero = 0°، الحادة Acute بين 0° و 90°، القائمة Right = 90°، المنفرجة Obtuse بين 90° و 180°، المستقيمة Straight = 180°، والمنعكسة Reflex بين 180° و 360°. ' +
      'وتحت في المربعات الخضراء الأربع علاقات الأساسية اللي بتحل كل مسائل الامتحان: ' +
      '١) الزاويتان المتتامتان — Complementary Angles — مجموعهم 90°، فلو زاوية 35° يبقى متممتها 90 - 35 = 55°. ' +
      '٢) الزاويتان المتكاملتان — Supplementary Angles — والزاويتين على خط مستقيم — Straight Line — مجموعهم 180°. ' +
      '٣) الزاويتان المتقابلتان بالرأس — Vertically Opposite Angles (حرف X) — متساويتين في القياس بالظبط! ' +
      '٤) الزوايا المتجمعة حول نقطة — Accumulative Angles at a Point — مجموعهم 360°. ' +
      'وفي التنبيه الكهرماني: لما يطلب الزاوية المنعكسة — Reflex Angle — لزاوية قياسها x، نطرح من 360° يعني 360° - x، والمنصّف — Angle Bisector — بيقسم الزاوية نصين قد بعض! ' +
      'والفخ الأحمر: أوعي تبدّلي بين Complementary (90° — حرف C قبل S) و Supplementary (180° — حرف S أكبر من C)!',
  },
  'u4-l2': {
    lessonId: 'u4-l2',
    unitNum: 4,
    titleEn: 'Parallelism: Z, F, U Rules & Beak Proof',
    subtitleEn: 'Lesson 4-2 Exam Whiteboard',
    keyTermsEn: ['Parallel Lines ∥', 'Transversal', 'Alternate Interior (Z)', 'Corresponding (F)', 'Co-Interior (U)', 'Auxiliary Line'],
    walkthroughScriptAr:
      'تعالي يا سندريلا على أشهر سبورة في هندسة أولى إعدادي: التوازي — Parallelism — وقواعد حروف Z و F و U! ' +
      'لما يكون عندك خطين متوازيين — Parallel Lines (L1 ∥ L2) — ويقطعهم قاطع — Transversal — بيطلعلك تلت حروف سحرية في المربع الأخضر: ' +
      'أول حرف هو حرف Z: زوايا متبادلة داخلياً — Alternate Interior Angles — ودول متساويين في القياس (Equal). ' +
      'تاني حرف هو حرف F: زوايا متناظرة — Corresponding Angles — واحدة برّه وواحدة جوه على نفس الجنب، ودول برضو متساويين في القياس (Equal). ' +
      'تالت حرف هو حرف U: زوايا داخلة وفي جهة واحدة من القاطع — Co-Interior Angles (Same Side) — ودول متكاملتين، يعني مجموعهم 180° (Supplementary)! ' +
      'وفي المربع الأزرق على اليمين: سر مسألة المنقار أو الـ M-Shape (Beak Proof)! لما تلاقي زاوية مكسورة بين خطين متوازيين، ارسمي خط مساعد موازي ليهم من عند رأس الزاوية — Draw Auxiliary Parallel Line — هتلاقي المسألة اتفكت لـ Z فوق و Z تحت (أو U فوق و U تحت) وتجمعي النصين! ' +
      'والفخ الأحمر في الامتحان: أوعي تقولي إن زوايا حرف U متساويين! حرف Z وحرف F هما اللي Equal، إنما حرف U دايماً Sum = 180°!',
  },
  'u4-l3': {
    lessonId: 'u4-l3',
    unitNum: 4,
    titleEn: 'Triangle Angles, Exterior Angle & Inequality',
    subtitleEn: 'Lesson 4-3 Exam Whiteboard',
    keyTermsEn: ['Interior Sum 180°', 'Exterior Angle', 'Remote Interior Angles', 'Triangle Inequality'],
    walkthroughScriptAr:
      'بصي يا سندريلا على سبورة المثلث — Triangle — فيها التلت نظريات اللي بيتكرروا في كل امتحان ترم أول! ' +
      'أول مربع أخضر: مجموع قياسات الزوايا الداخلة لأي مثلث — Sum of Interior Angles of a Triangle — دايماً يساوي 180°. ' +
      'تاني مربع أخضر وهو نجم الامتحان: الزاوية الخارجة للمثلث — Exterior Angle of a Triangle — قياسها يساوي مجموع الزاويتين الداخلتين ما عدا المجاورة لها — Sum of the Two Remote Interior Angles! ' +
      'يعني في الرسمة لو الزاويتين البعاد 50° و 70°، يبقى الزاوية الخارجة على طول 50 + 70 = 120° من غير ما نحسب المجاورة! ' +
      'وتالت مربع أزرق تحت: متباينة المثلث — الـ Triangle Inequality — عشان تلت أضلاع ينفعوا يعملوا مثلث، لازم مجموع أصغر ضلعين يكون أكبر من (Strictly Greater Than >) الضلع الثالث! ' +
      'وفي التنبيه الكهرماني: لو ادّاكِ ضلعين في مثلث مثلاً 3 cm و 5 cm وطلب الضلع الثالث؟ الضلع الثالث لازم يكون محصور بين الطرح والجمع: (5 - 3) < third side < (5 + 3)، يعني بين 2 و 8، فأكبر عدد صحيح ينفع هو 7 cm! ' +
      'والفخ الأحمر: لو مجموع الضلعين الصغيرين طلع يساوي الضلع الكبير بالظبط زي 3 + 4 = 7، أوعي تقولي ينفع مثلث! لازم أكبر منه مش يساويه!',
  },
  'u4-l4': {
    lessonId: 'u4-l4',
    unitNum: 4,
    titleEn: 'Quadrilaterals Family & Diagonals Map',
    subtitleEn: 'Lesson 4-4 Exam Whiteboard',
    keyTermsEn: ['Quadrilateral 360°', 'Parallelogram', 'Rectangle', 'Rhombus', 'Square', 'Diagonals'],
    walkthroughScriptAr:
      'تعالي يا سندريلا نشوف سبورة شجرة عائلة الأشكال الرباعية — Quadrilaterals Family Tree — اللي هتحلك كل أسئلة Choose و Complete في ثانية! ' +
      'فوق في الشريط الكهرماني: مجموع الزوايا الداخلة لأي شكل رباعي — Quadrilateral — يساوي 360°. ' +
      'الأب الكبير في النص في المربع الأزرق هو متوازي الأضلاع — الـ Parallelogram: كل ضلعين قصاد بعض متوازيين ومتساويين، كل زاويتين قصاد بعض متساويين، كل زاويتين متتاليتين مجموعهم 180°، والقطرين ينصّف كل منهما الآخر — Diagonals Bisect Each Other. ' +
      'ولاد متوازي الأضلاع التلاتة في المربعات الخضراء تحتيه بالأسهم: ' +
      '١) المستطيل — الـ Rectangle: متوازي أضلاع زواياه قوائم (90°)، والقطران متساويان في الطول — Diagonals Equal (AC = BD). ' +
      '٢) المعين — الـ Rhombus: متوازي أضلاع أضلاعه كلها متساوية، والقطران متعامدان — Diagonals Perpendicular (AC ⊥ BD) — وبينصّفوا زوايا الرؤوس. ' +
      '٣) المربع — الـ Square: ده البطل اللي واخد كل الصفات مع بعض! أضلاع متساوية + زوايا 90° + قطران متساويان ومتعامدان، والقطر بيقسم الزاوية لـ 45° و 45°! ' +
      'والفخ الأحمر في الامتحان: شبه المنحرف — الـ Trapezium — فيه زوج واحد بس من الأضلاع المتوازية مش زوجين، وقطرا المستطيل مش متعامدين، وقطرا المعين مش متساويين!',
  },
  'u4-l5': {
    lessonId: 'u4-l5',
    unitNum: 4,
    titleEn: 'Polygons Angles & Axes of Symmetry',
    subtitleEn: 'Lesson 4-5 Exam Whiteboard',
    keyTermsEn: ['Convex / Concave', 'Interior Sum (n-2)×180°', 'Regular Polygon', 'Exterior Angle 360°/n', 'Axis of Symmetry'],
    walkthroughScriptAr:
      'بصي يا سندريلا على سبورة المضلعات ومحاور التماثل — Polygons and Axes of Symmetry. ' +
      'أول فرق سريع في المربع الأزرق فوق: المضلع المحدّب — Convex Polygon — كل زواياه الداخلة أصغر من 180°، إنما المضلع المقعّر — Concave Polygon — فيه زاوية واحدة على الأقل منعكسة — Reflex Angle > 180° — داخلة لجوه! ' +
      'تحتيهم التلت قوانين الذهبية في المربع الأخضر لمضلع عدد أضلاعه n: ' +
      '١) مجموع الزوايا الداخلة — Sum of Interior Angles = (n - 2) times 180°. مثلاً الخماسي Pentagon n=5 يبقى 3 times 180° = 540°، والسداسي Hexagon n=6 يبقى 720°. ' +
      '٢) لو المضلع منتظم — Regular Polygon — كل زاوية داخلة تساوي (n - 2) times 180° divided by n، أو الأسرع تجيبي الخارجة الأول! ' +
      '٣) مجموع الزوايا الخارجة لأي مضلع محدب دايماً 360°، ففي المضلع المنتظم الزاوية الخارجة = 360° / n، وعدد الأضلاع n = 360° divided by Exterior Angle! ' +
      'وفي المربع الكهرماني جدول محاور التماثل — Axes of Symmetry — اللي لازم ييجي في الامتحان: ' +
      'المتوازي = 0، المستطيل = 2، المعين = 2، المثلث المتساوي الساقين = 1، المثلث المتساوي الأضلاع = 3، المربع = 4، والسداسي المنتظم = 6. ' +
      'والفخ الأحمر: متوازي الأضلاع — Parallelogram — عدد محاور تماثله صفر (Zero Axes of Symmetry) أوعي تقولي 2!',
  },
  'u4-l6': {
    lessonId: 'u4-l6',
    unitNum: 4,
    titleEn: 'Coordinate Plane, Projections & Midpoint',
    subtitleEn: 'Lesson 4-6 Exam Whiteboard',
    keyTermsEn: ['Quadrants I–IV', 'X-axis / Y-axis', 'Projection', 'Midpoint Formula', 'Fourth Vertex'],
    walkthroughScriptAr:
      'تعالي يا سندريلا على آخر سبورة في الترم الأول: الإحداثيات — Coordinates — ودي أمتع درس في الهندسة! ' +
      'أول جزء في المربع الأزرق على الشمال هي شبكة الأرباع الأربعة — Four Quadrants — بنعدّهم عكس عقارب الساعة: ' +
      'الربع الأول Q1: (+, +)، الربع الثاني Q2: (-, +)، الربع الثالث Q3: (-, -)، والربع الرابع Q4: (+, -). ' +
      'وفي التنبيه الكهرماني للوقوع على المحاور والمساقط — Axes & Projections: ' +
      'أي نقطة على محور السينات — X-axis — يبقى الـ y بتاعتها بصفر (x, 0)، وده برضو مسقطها على محور X — Projection on X-axis. ' +
      'وأي نقطة على محور الصادات — Y-axis — يبقى الـ x بتاعتها بصفر (0, y)، وده مسقطها على محور Y — Projection on Y-axis! ' +
      'وفي المربع الأخضر على اليمين قانون نقطة المنتصف — الـ Midpoint Formula — بين نقطتين A(x1, y1) و B(x2, y2): ' +
      'اجمعي الـ x واقسمي على 2، واجمعي الـ y واقسمي على 2: ((x1 + x2)/2 , (y1 + y2)/2). ' +
      'وكمان لو طلب الرأس الرابع D لمتوازي أضلاع أو مستطيل ABCD؟ لأن القطرين بينصّفوا بعض، يبقى D = A + C - B! ' +
      'والفخ الأحمر في الامتحان: أوعي تطرحي في قانون الـ Midpoint! القانون فيه جمع (+) مش طرح (-)، وأوعي تبدّلي شرط المحاور: على محور Y معناها x = 0 مش y = 0!',
  },
};
