import React, { useState } from 'react';
import { Loader2, Volume2, X, ZoomIn } from 'lucide-react';
import { MATH_WHITEBOARD_META, type MathWhiteboardMeta } from './mathWhiteboardData';
import { playTapSfx } from '../audio/sfx';

/**
 * Project Cinderella v2.1 — 16 Color-Coded Annotated Visual Whiteboards
 * 4-Color Semantic System (inspired by Exam Whiteboard strategy):
 * - TRAP  (#EF4444 border / #FEF2F2 fill / #991B1B ink): Forbidden / Exam Trap
 * - MOVE  (#0284C7 border / #F0F9FF fill / #075985 ink): Given / Action Move / Step Arrow
 * - RULE  (#10B981 border / #ECFDF5 fill / #065F46 ink): Secured Rule / Formula / Result
 * - WATCH (#D9822B border / #FFFBEB fill / #92400E ink): Watch-Out / Unit or Sign Check
 *
 * Strict Portrait 358px Safety:
 * - viewBox="0 0 360 284" on every whiteboard
 * - Top-right corner (x: 294..360, y: 0..32) kept clear for non-overlapping Zoom button
 * - textAnchor="middle" on all boxed formulas with >= 14px horizontal padding & 2-line wrap
 */

const C = {
  bg: '#FFFFFF',
  grid: '#E2E8F0',
  ink: '#0F172A',
  muted: '#475569',
  trapStroke: '#EF4444',
  trapFill: '#FEF2F2',
  trapInk: '#991B1B',
  moveStroke: '#0284C7',
  moveFill: '#F0F9FF',
  moveInk: '#075985',
  ruleStroke: '#10B981',
  ruleFill: '#ECFDF5',
  ruleInk: '#065F46',
  watchStroke: '#D9822B',
  watchFill: '#FFFBEB',
  watchInk: '#92400E',
};

const FONT = 'ui-sans-serif, system-ui, -apple-system, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

interface BoxProps {
  x: number;
  y: number;
  w: number;
  h: number;
  tone: 'trap' | 'move' | 'rule' | 'watch';
  badge?: string;
  line1: string;
  line2?: string;
  line3?: string;
  mono?: boolean;
}

const ToneBox: React.FC<BoxProps> = ({ x, y, w, h, tone, badge, line1, line2, line3, mono }) => {
  const stroke =
    tone === 'trap' ? C.trapStroke : tone === 'move' ? C.moveStroke : tone === 'rule' ? C.ruleStroke : C.watchStroke;
  const fill =
    tone === 'trap' ? C.trapFill : tone === 'move' ? C.moveFill : tone === 'rule' ? C.ruleFill : C.watchFill;
  const ink =
    tone === 'trap' ? C.trapInk : tone === 'move' ? C.moveInk : tone === 'rule' ? C.ruleInk : C.watchInk;
  const cx = x + w / 2;
  const hasBadge = Boolean(badge);
  const topOffset = hasBadge ? y + 18 : y + 14;
  const bodyCenter = hasBadge ? y + 18 + (h - 18) / 2 : y + h / 2;
  const lines = [line1, line2, line3].filter(Boolean) as string[];
  const ff = mono ? MONO : FONT;

  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="10" fill={fill} stroke={stroke} strokeWidth="1.6" />
      {hasBadge && (
        <text
          x={cx}
          y={topOffset - 4}
          textAnchor="middle"
          fontFamily={FONT}
          fontSize="8.5"
          fontWeight="800"
          fill={stroke}
          letterSpacing="0.4"
        >
          {badge}
        </text>
      )}
      {lines.length === 1 && (
        <text
          x={cx}
          y={bodyCenter + 3.5}
          textAnchor="middle"
          fontFamily={ff}
          fontSize="10.2"
          fontWeight="700"
          fill={ink}
        >
          {lines[0]}
        </text>
      )}
      {lines.length === 2 && (
        <>
          <text
            x={cx}
            y={bodyCenter - 3.5}
            textAnchor="middle"
            fontFamily={ff}
            fontSize="9.8"
            fontWeight="700"
            fill={ink}
          >
            {lines[0]}
          </text>
          <text
            x={cx}
            y={bodyCenter + 10}
            textAnchor="middle"
            fontFamily={ff}
            fontSize="9.4"
            fontWeight="600"
            fill={ink}
          >
            {lines[1]}
          </text>
        </>
      )}
      {lines.length === 3 && (
        <>
          <text x={cx} y={bodyCenter - 9} textAnchor="middle" fontFamily={ff} fontSize="9.2" fontWeight="700" fill={ink}>
            {lines[0]}
          </text>
          <text x={cx} y={bodyCenter + 3.5} textAnchor="middle" fontFamily={ff} fontSize="9.2" fontWeight="600" fill={ink}>
            {lines[1]}
          </text>
          <text x={cx} y={bodyCenter + 16} textAnchor="middle" fontFamily={ff} fontSize="9.2" fontWeight="600" fill={ink}>
            {lines[2]}
          </text>
        </>
      )}
    </g>
  );
};

const BoardFrame: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => (
  <svg
    viewBox="0 0 360 284"
    direction="ltr"
    className="w-full h-auto block select-none"
    role="img"
    aria-label={title}
  >
    <defs>
      <pattern id="wb-dots" width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="0.8" fill={C.grid} />
      </pattern>
      <marker id="arr-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill={C.moveStroke} />
      </marker>
      <marker id="arr-green" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill={C.ruleStroke} />
      </marker>
    </defs>
    <rect x="0" y="0" width="360" height="284" rx="14" fill={C.bg} />
    <rect x="0" y="0" width="360" height="284" rx="14" fill="url(#wb-dots)" />
    {/* Header kept left of x=286 so top-right Zoom pill never overlaps */}
    <text x="14" y="20" fontFamily={FONT} fontSize="11.5" fontWeight="800" fill={C.ink}>
      {title}
    </text>
    <text x="14" y="33" fontFamily={FONT} fontSize="8.5" fontWeight="600" fill={C.muted}>
      {subtitle}
    </text>
    <line x1="12" y1="40" x2="348" y2="40" stroke={C.grid} strokeWidth="1" />
    {children}
  </svg>
);

const SvgFrac: React.FC<{
  cx: number;
  cy: number;
  num: string;
  den: string;
  w?: number;
  color: string;
  size?: number;
}> = ({ cx, cy, num, den, w = 22, color, size = 9.5 }) => (
  <g>
    <text x={cx} y={cy - 3.5} textAnchor="middle" fontFamily={MONO} fontSize={size} fontWeight="800" fill={color}>
      {num}
    </text>
    <line x1={cx - w / 2} y1={cy - 0.5} x2={cx + w / 2} y2={cy - 0.5} stroke={color} strokeWidth="1.35" strokeLinecap="round" />
    <text x={cx} y={cy + 9.5} textAnchor="middle" fontFamily={MONO} fontSize={size} fontWeight="800" fill={color}>
      {den}
    </text>
  </g>
);

function renderWhiteboardSvg(lessonId: string): React.ReactNode {
  switch (lessonId) {
    /* =========================== UNIT 1 =========================== */
    case 'u1-l1':
      return (
        <BoardFrame title="1-1 Proportion & Cross-Multiply" subtitle="Extremes, Means & Proportional Graph">
          {/* MOVE: Cross Multiply with true stacked fractions */}
          <rect x="12" y="48" width="162" height="72" rx="10" fill={C.moveFill} stroke={C.moveStroke} strokeWidth="1.6" />
          <rect x="12" y="48" width="162" height="17" rx="10" fill={C.moveStroke} fillOpacity="0.14" />
          <text x="93" y="60" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="800" fill={C.moveStroke}>
            MOVE: CROSS MULTIPLY
          </text>
          <SvgFrac cx={64} cy={80} num="a" den="b" w={18} color={C.moveInk} size={9.5} />
          <text x="93" y="83" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="800" fill={C.moveInk}>=</text>
          <SvgFrac cx={122} cy={80} num="c" den="d" w={18} color={C.moveInk} size={9.5} />
          <text x="93" y="102" textAnchor="middle" fontFamily={FONT} fontSize="8.3" fontWeight="700" fill={C.moveInk}>
            Extremes (a,d) = Means (b,c)
          </text>
          <text x="93" y="114" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fontWeight="800" fill={C.moveInk}>
            a × d  =  b × c
          </text>

          <line x1="176" y1="84" x2="188" y2="84" stroke={C.moveStroke} strokeWidth="2" markerEnd="url(#arr-cyan)" />

          {/* RULE: Solve for x with true stacked fractions */}
          <rect x="190" y="48" width="158" height="72" rx="10" fill={C.ruleFill} stroke={C.ruleStroke} strokeWidth="1.6" />
          <rect x="190" y="48" width="158" height="17" rx="10" fill={C.ruleStroke} fillOpacity="0.14" />
          <text x="269" y="60" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="800" fill={C.ruleStroke}>
            RULE: SOLVE FOR x
          </text>
          <SvgFrac cx={240} cy={80} num="12" den="16" w={22} color={C.ruleInk} size={9.5} />
          <text x="269" y="83" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="800" fill={C.ruleInk}>=</text>
          <SvgFrac cx={298} cy={80} num="21" den="x" w={22} color={C.ruleInk} size={9.5} />
          <text x="269" y="102" textAnchor="middle" fontFamily={MONO} fontSize="8.8" fontWeight="700" fill={C.ruleInk}>
            x = (16 × 21) ÷ 12
          </text>
          <text x="269" y="114" textAnchor="middle" fontFamily={MONO} fontSize="9.8" fontWeight="800" fill={C.ruleInk}>
            x = 28  ✓
          </text>
          {/* Graph check */}
          <ToneBox
            x={12}
            y={128}
            w={162}
            h={78}
            tone="watch"
            badge="WATCH: GRAPH TEST"
            line1="1) Straight Line"
            line2="2) Passes Origin (0, 0)"
            line3="Both required!"
          />
          {/* Mini graph inside right half */}
          <rect x="190" y="128" width="158" height="78" rx="10" fill="#F8FAFC" stroke={C.ruleStroke} strokeWidth="1.4" />
          <line x1="214" y1="194" x2="334" y2="194" stroke={C.ink} strokeWidth="1.4" />
          <line x1="214" y1="194" x2="214" y2="140" stroke={C.ink} strokeWidth="1.4" />
          <line x1="214" y1="194" x2="318" y2="146" stroke={C.ruleStroke} strokeWidth="2.4" />
          <circle cx="214" cy="194" r="3.5" fill={C.ruleStroke} />
          <text x="275" y="143" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="800" fill={C.ruleInk}>
            Proportional ✓
          </text>
          <text x="228" y="203" textAnchor="middle" fontFamily={MONO} fontSize="8" fontWeight="700" fill={C.muted}>
            (0,0)
          </text>
          <line x1="214" y1="172" x2="318" y2="156" stroke={C.trapStroke} strokeWidth="1.6" strokeDasharray="4 3" />
          <text x="306" y="176" textAnchor="middle" fontFamily={FONT} fontSize="8" fontWeight="700" fill={C.trapInk}>
            No (0,0) ✕
          </text>
          <ToneBox
            x={12}
            y={214}
            w={336}
            h={60}
            tone="trap"
            badge="EXAM TRAP: NEVER MULTIPLY ACROSS"
            line1="Cross-multiply diagonals (a×d = b×c), NOT a×c = b×d"
            line2="Partner of x goes in Denominator!"
          />
        </BoardFrame>
      );

    case 'u1-l2':
      return (
        <BoardFrame title="1-2 Scale, Sharing & Percent" subtitle="Ratio Applications & Unit Safety">
          {/* RULE: Scale Drawing with true stacked fraction */}
          <rect x="12" y="48" width="164" height="72" rx="10" fill={C.ruleFill} stroke={C.ruleStroke} strokeWidth="1.6" />
          <rect x="12" y="48" width="164" height="17" rx="10" fill={C.ruleStroke} fillOpacity="0.14" />
          <text x="94" y="60" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="800" fill={C.ruleStroke}>
            RULE: SCALE DRAWING
          </text>
          <text x="53" y="83" textAnchor="middle" fontFamily={MONO} fontSize="9.2" fontWeight="800" fill={C.ruleInk}>
            Scale =
          </text>
          <SvgFrac cx={124} cy={80} num="Drawing" den="Real" w={54} color={C.ruleInk} size={8.8} />
          <text x="94" y="103" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="700" fill={C.ruleInk}>
            {'< 1 → Minimization  |  > 1 → Magnification'}
          </text>
          <ToneBox
            x={184}
            y={48}
            w={164}
            h={72}
            tone="watch"
            badge="WATCH: SAME UNITS FIRST"
            line1="1 km = 100,000 cm"
            line2="1 m  = 100 cm"
            line3="1 cm = 10 mm"
            mono
          />
          <ToneBox
            x={12}
            y={128}
            w={164}
            h={76}
            tone="move"
            badge="MOVE: PROPORTIONAL DIV"
            line1="Ratio a : b → Sum = a + b"
            line2="1 Part = Total ÷ (a + b)"
            line3="Share = Ratio × 1 Part"
          />
          <ToneBox
            x={184}
            y={128}
            w={164}
            h={76}
            tone="rule"
            badge="RULE: DISCOUNT vs TAX"
            line1="Discount: 100% − d%"
            line2="Tax/Profit: 100% + t%"
            line3="New = Orig × (% / 100)"
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: FIND ORIGINAL PRICE AFTER DISCOUNT"
            line1="Paid 340 LE after 15% off → 340 = 85% (NOT 15%!)"
            line2="Original = (340 × 100) ÷ 85 = 400 LE  ✓"
            mono
          />
        </BoardFrame>
      );

    case 'u1-l3':
      return (
        <BoardFrame title="1-3 Sets, Subsets & Venn Ops" subtitle="Element vs Set Symbols & Subsets">
          <ToneBox
            x={12}
            y={48}
            w={164}
            h={64}
            tone="watch"
            badge="WATCH: ELEMENT vs SET"
            line1="Element (no braces): ∈ , ∉"
            line2="Set {braces}: ⊂ , ⊄"
          />
          <ToneBox
            x={184}
            y={48}
            w={164}
            h={64}
            tone="rule"
            badge="RULE: SUBSETS COUNT"
            line1="Subsets of n elements = 2ⁿ"
            line2="e.g. n = 3 → 2³ = 8 subsets"
            mono
          />
          {/* Venn Visuals */}
          <rect x="12" y="120" width="164" height="84" rx="10" fill={C.moveFill} stroke={C.moveStroke} strokeWidth="1.5" />
          <text x="94" y="135" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="800" fill={C.moveStroke}>
            UNION (A ∪ B) = ALL
          </text>
          <circle cx="76" cy="166" r="24" fill="#38BDF8" fillOpacity="0.35" stroke={C.moveStroke} strokeWidth="1.8" />
          <circle cx="112" cy="166" r="24" fill="#38BDF8" fillOpacity="0.35" stroke={C.moveStroke} strokeWidth="1.8" />
          <text x="64" y="170" textAnchor="middle" fontFamily={FONT} fontSize="10" fontWeight="800" fill={C.moveInk}>A</text>
          <text x="124" y="170" textAnchor="middle" fontFamily={FONT} fontSize="10" fontWeight="800" fill={C.moveInk}>B</text>
          <text x="94" y="199" textAnchor="middle" fontFamily={FONT} fontSize="8.3" fontWeight="700" fill={C.moveInk}>
            No repetition!
          </text>

          <rect x="184" y="120" width="164" height="84" rx="10" fill={C.ruleFill} stroke={C.ruleStroke} strokeWidth="1.5" />
          <text x="266" y="135" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="800" fill={C.ruleStroke}>
            INTERSECTION (A ∩ B)
          </text>
          <circle cx="248" cy="166" r="24" fill="#FFFFFF" fillOpacity="0.8" stroke={C.ruleStroke} strokeWidth="1.8" />
          <circle cx="284" cy="166" r="24" fill="#FFFFFF" fillOpacity="0.8" stroke={C.ruleStroke} strokeWidth="1.8" />
          <ellipse cx="266" cy="166" rx="8" ry="18" fill="#10B981" fillOpacity="0.55" />
          <text x="236" y="170" textAnchor="middle" fontFamily={FONT} fontSize="10" fontWeight="800" fill={C.ruleInk}>A</text>
          <text x="296" y="170" textAnchor="middle" fontFamily={FONT} fontSize="10" fontWeight="800" fill={C.ruleInk}>B</text>
          <text x="266" y="199" textAnchor="middle" fontFamily={FONT} fontSize="8.3" fontWeight="700" fill={C.ruleInk}>
            Common only (Disjoint → ∅)
          </text>

          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: EMPTY SET ∅ vs {∅}"
            line1="Empty Set = ∅ or { }   |   ∅ ⊂ Every Set"
            line2="{∅} is NOT empty — NEVER write braces around ∅!"
          />
        </BoardFrame>
      );

    case 'u1-l4':
      return (
        <BoardFrame title="1-4 Integers & Sign Rules" subtitle="Addition/Subtraction vs Multiply/Divide">
          <ToneBox
            x={12}
            y={48}
            w={164}
            h={78}
            tone="move"
            badge="MOVE: ADDING INTEGERS"
            line1="Same signs: Add, keep sign"
            line2="(-4) + (-5) = -9"
            line3="Diff signs: Subtract, big sign"
          />
          <ToneBox
            x={184}
            y={48}
            w={164}
            h={78}
            tone="rule"
            badge="RULE: MULTIPLY & DIVIDE"
            line1="(+)(+) = +   |   (-)(-) = +"
            line2="(+)(-) = -   |   (-)(+) = -"
            line3="Same → +  |  Different → -"
            mono
          />
          <ToneBox
            x={12}
            y={134}
            w={164}
            h={70}
            tone="watch"
            badge="WATCH: DOUBLE NEGATIVE"
            line1="a − (−b)  =  a + b"
            line2="Example: 3 − (−5) = 8"
            mono
          />
          <ToneBox
            x={184}
            y={134}
            w={164}
            h={70}
            tone="watch"
            badge="WATCH: ABSOLUTE VALUE"
            line1="|−7| = 7   and   |7| = 7"
            line2="|x| ≥ 0  (Distance from 0)"
            mono
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: ADD vs MULTIPLY NEGATIVES"
            line1="(-3) + (-3) = -6  (Keep negative in addition!)"
            line2="(-3) × (-3) = +9  (Positive ONLY in multiply/divide!)"
            mono
          />
        </BoardFrame>
      );

    case 'u1-l5':
      return (
        <BoardFrame title="1-5 Rational Numbers (Q)" subtitle="Fractions, Decimals & Inverses">
          {/* MOVE: Add & Subtract with stacked fractions */}
          <rect x="12" y="48" width="164" height="74" rx="10" fill={C.moveFill} stroke={C.moveStroke} strokeWidth="1.6" />
          <rect x="12" y="48" width="164" height="17" rx="10" fill={C.moveStroke} fillOpacity="0.14" />
          <text x="94" y="60" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="800" fill={C.moveStroke}>
            MOVE: ADD & SUBTRACT
          </text>
          <text x="94" y="77" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="700" fill={C.moveInk}>
            1) Common Denominator
          </text>
          <SvgFrac cx={44} cy={101} num="a" den="c" w={16} color={C.moveInk} size={9} />
          <text x="61" y="104" textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="800" fill={C.moveInk}>+</text>
          <SvgFrac cx={78} cy={101} num="b" den="c" w={16} color={C.moveInk} size={9} />
          <text x="96" y="104" textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="800" fill={C.moveInk}>=</text>
          <SvgFrac cx={132} cy={101} num="a + b" den="c" w={38} color={C.moveInk} size={9} />

          {/* RULE: Multiply & Divide with stacked fractions */}
          <rect x="184" y="48" width="164" height="74" rx="10" fill={C.ruleFill} stroke={C.ruleStroke} strokeWidth="1.6" />
          <rect x="184" y="48" width="164" height="17" rx="10" fill={C.ruleStroke} fillOpacity="0.14" />
          <text x="266" y="60" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="800" fill={C.ruleStroke}>
            RULE: MULTIPLY & DIVIDE
          </text>
          <text x="266" y="77" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="700" fill={C.ruleInk}>
            Divide: Keep • Change • Flip
          </text>
          <SvgFrac cx={206} cy={101} num="a" den="b" w={15} color={C.ruleInk} size={8.8} />
          <text x="223" y="104" textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="800" fill={C.ruleInk}>÷</text>
          <SvgFrac cx={240} cy={101} num="c" den="d" w={15} color={C.ruleInk} size={8.8} />
          <text x="257" y="104" textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="800" fill={C.ruleInk}>=</text>
          <SvgFrac cx={274} cy={101} num="a" den="b" w={15} color={C.ruleInk} size={8.8} />
          <text x="291" y="104" textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="800" fill={C.ruleInk}>×</text>
          <SvgFrac cx={310} cy={101} num="d" den="c" w={15} color={C.ruleInk} size={8.8} />

          {/* WATCH: Two Inverses with stacked fractions */}
          <rect x="12" y="130" width="164" height="74" rx="10" fill={C.watchFill} stroke={C.watchStroke} strokeWidth="1.6" />
          <rect x="12" y="130" width="164" height="17" rx="10" fill={C.watchStroke} fillOpacity="0.14" />
          <text x="94" y="142" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="800" fill={C.watchStroke}>
            WATCH: TWO INVERSES
          </text>
          <text x="94" y="159" textAnchor="middle" fontFamily={FONT} fontSize="8.3" fontWeight="700" fill={C.watchInk}>
            Additive: flip sign  |  Mult.: flip
          </text>
          <text x="44" y="185" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fontWeight="800" fill={C.watchInk}>−</text>
          <SvgFrac cx={58} cy={182} num="3" den="4" w={14} color={C.watchInk} size={8.8} />
          <text x="94" y="185" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="800" fill={C.watchStroke}>Mult.↔</text>
          <text x="124" y="185" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fontWeight="800" fill={C.watchInk}>−</text>
          <SvgFrac cx={138} cy={182} num="4" den="3" w={14} color={C.watchInk} size={8.8} />

          {/* RULE: Number Sets Nest with stacked a/b */}
          <rect x="184" y="130" width="164" height="74" rx="10" fill={C.ruleFill} stroke={C.ruleStroke} strokeWidth="1.6" />
          <rect x="184" y="130" width="164" height="17" rx="10" fill={C.ruleStroke} fillOpacity="0.14" />
          <text x="266" y="142" textAnchor="middle" fontFamily={FONT} fontSize="8.4" fontWeight="800" fill={C.ruleStroke}>
            RULE: NUMBER SETS NEST
          </text>
          <text x="266" y="159" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fontWeight="800" fill={C.ruleInk}>
            N  ⊂  Z  ⊂  Q
          </text>
          <text x="218" y="185" textAnchor="middle" fontFamily={MONO} fontSize="8.8" fontWeight="700" fill={C.ruleInk}>{'Q = {'}</text>
          <SvgFrac cx={243} cy={182} num="a" den="b" w={14} color={C.ruleInk} size={8.5} />
          <text x="296" y="185" textAnchor="middle" fontFamily={MONO} fontSize="8.5" fontWeight="700" fill={C.ruleInk}>{': a,b ∈ Z, b ≠ 0 }'}</text>

          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: ZERO HAS NO MULTIPLICATIVE INVERSE"
            line1="Denominator can NEVER be 0 (division by 0 is Undefined!)"
            line2="Multiplicative inverse keeps the negative sign intact!"
          />
        </BoardFrame>
      );

    /* =========================== UNIT 2 =========================== */
    case 'u2-l1':
      return (
        <BoardFrame title="2-1 Algebraic Expressions" subtitle="Like Terms & Distributive Property">
          <ToneBox
            x={12}
            y={48}
            w={164}
            h={74}
            tone="move"
            badge="MOVE: ANATOMY OF 5x + 7"
            line1="Coefficient = 5"
            line2="Variable = x"
            line3="Constant Term = +7"
          />
          <ToneBox
            x={184}
            y={48}
            w={164}
            h={74}
            tone="rule"
            badge="RULE: LIKE TERMS"
            line1="Same Variable & Same Power"
            line2="3x + 4x = 7x  ✓"
            line3="Add Coefficients ONLY!"
            mono
          />
          <ToneBox
            x={12}
            y={130}
            w={164}
            h={74}
            tone="move"
            badge="MOVE: DISTRIBUTIVE"
            line1="a(b + c) = ab + ac"
            line2="3(2x − 5) = 6x − 15"
            line3="Multiply EVERY term inside"
            mono
          />
          <ToneBox
            x={184}
            y={130}
            w={164}
            h={74}
            tone="watch"
            badge="WATCH: SUBTRACT FROM"
            line1="Subtract A from B"
            line2="Write B FIRST:  B − A"
            line3="Flip signs of A!"
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: UNLIKE TERMS & MINUS BEFORE BRACKET"
            line1="3x + 5 CANNOT become 8x!  |  x + x = 2x (NOT x²)"
            line2="−(2x − 3) = −2x + 3  (Distribute the minus sign!)"
            mono
          />
        </BoardFrame>
      );

    case 'u2-l2':
      return (
        <BoardFrame title="2-2 Linear Equations" subtitle="Balance Method & Substitution Set">
          <ToneBox
            x={12}
            y={48}
            w={104}
            h={72}
            tone="move"
            badge="STEP 1: MOVE ±"
            line1="3x + 5 = 17"
            line2="3x = 17 − 5"
            line3="3x = 12"
            mono
          />
          <line x1="118" y1="84" x2="128" y2="84" stroke={C.moveStroke} strokeWidth="2" markerEnd="url(#arr-cyan)" />
          <ToneBox
            x={130}
            y={48}
            w={104}
            h={72}
            tone="move"
            badge="STEP 2: DIVIDE"
            line1="3x ÷ 3 = 12 ÷ 3"
            line2="x = 4"
            line3="Isolate x"
            mono
          />
          <line x1="236" y1="84" x2="246" y2="84" stroke={C.ruleStroke} strokeWidth="2" markerEnd="url(#arr-green)" />
          <ToneBox
            x={248}
            y={48}
            w={100}
            h={72}
            tone="rule"
            badge="STEP 3: CHECK"
            line1="3(4) + 5 = 17 ✓"
            line2="S.S. = { 4 }"
            mono
          />
          <ToneBox
            x={12}
            y={128}
            w={336}
            h={76}
            tone="watch"
            badge="WATCH: CHECK THE SUBSTITUTION SET (N vs Z vs Q)"
            line1="Example: x + 5 = 3  →  x = −2"
            line2="In N (0,1,2,...): S.S. = ∅   |   In Z or Q: S.S. = { −2 }"
            line3="Decimal x = 0.5 → In Z: S.S. = ∅   |   In Q: { 0.5 }"
            mono
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: BRACES & SIGN FLIP"
            line1="Always write Solution Set inside braces: S.S. = { 4 }"
            line2="Moving +5 across '=' changes sign to −5!"
          />
        </BoardFrame>
      );

    /* =========================== UNIT 3 =========================== */
    case 'u3-l1':
      return (
        <BoardFrame title="3-1 Organizing Data" subtitle="Stem-Leaf, Box Plot & Misleading Graphs">
          <ToneBox
            x={12}
            y={48}
            w={164}
            h={70}
            tone="move"
            badge="MOVE: STEM-AND-LEAF"
            line1="Key: 2 | 5 = 25"
            line2="Stem = Tens | Leaf = Ones"
            line3="Order leaves ascending!"
            mono
          />
          <ToneBox
            x={184}
            y={48}
            w={164}
            h={70}
            tone="rule"
            badge="RULE: 5-NUMBER SUMMARY"
            line1="Min • Q1 • Median(Q2)"
            line2="Q3 • Max"
            line3="Box Plot spans Q1 to Q3"
          />
          {/* Mini Box Plot */}
          <rect x="12" y="126" width="336" height="78" rx="10" fill={C.watchFill} stroke={C.watchStroke} strokeWidth="1.5" />
          <text x="180" y="141" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="800" fill={C.watchStroke}>
            WATCH: BOX PLOT & SPREAD FORMULAS
          </text>
          <line x1="48" y1="166" x2="312" y2="166" stroke={C.ink} strokeWidth="1.8" />
          <line x1="48" y1="156" x2="48" y2="176" stroke={C.ink} strokeWidth="2" />
          <line x1="312" y1="156" x2="312" y2="176" stroke={C.ink} strokeWidth="2" />
          <rect x="115" y="153" width="130" height="26" rx="4" fill={C.ruleFill} stroke={C.ruleStroke} strokeWidth="2" />
          <line x1="184" y1="153" x2="184" y2="179" stroke={C.moveStroke} strokeWidth="2.5" />
          <text x="48" y="191" textAnchor="middle" fontFamily={MONO} fontSize="8.5" fontWeight="700" fill={C.watchInk}>Min</text>
          <text x="115" y="191" textAnchor="middle" fontFamily={MONO} fontSize="8.5" fontWeight="700" fill={C.ruleInk}>Q1</text>
          <text x="184" y="191" textAnchor="middle" fontFamily={MONO} fontSize="8.5" fontWeight="700" fill={C.moveInk}>Median</text>
          <text x="245" y="191" textAnchor="middle" fontFamily={MONO} fontSize="8.5" fontWeight="700" fill={C.ruleInk}>Q3</text>
          <text x="312" y="191" textAnchor="middle" fontFamily={MONO} fontSize="8.5" fontWeight="700" fill={C.watchInk}>Max</text>
          <text x="180" y="201" textAnchor="middle" fontFamily={FONT} fontSize="8" fontWeight="700" fill={C.watchInk}>
            Range = Max − Min   |   IQR = Q3 − Q1
          </text>

          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: MISLEADING GRAPH"
            line1="Vertical axis NOT starting at 0 exaggerates small differences"
            line2="Statistical Question MUST have variable answers!"
          />
        </BoardFrame>
      );

    case 'u3-l2':
      return (
        <BoardFrame title="3-2 Arithmetic Mean (x̄)" subtitle="Raw Data, Frequency Table & Outliers">
          <ToneBox
            x={12}
            y={48}
            w={164}
            h={74}
            tone="rule"
            badge="RULE: RAW MEAN"
            line1="x̄ = Sum of Values ÷ Count"
            line2="Sum = Mean × Count"
            line3="Use Sum to find missing x!"
            mono
          />
          <ToneBox
            x={184}
            y={48}
            w={164}
            h={74}
            tone="move"
            badge="MOVE: FREQUENCY TABLE"
            line1="1) Multiply each (x × f)"
            line2="2) Sum all (x × f)"
            line3="x̄ = ∑(x · f) ÷ ∑f"
            mono
          />
          <ToneBox
            x={12}
            y={130}
            w={336}
            h={74}
            tone="watch"
            badge="WATCH: EFFECT OF AN OUTLIER"
            line1="Outlier = extreme value far from the rest of the data"
            line2="Mean is PULLED toward the outlier!"
            line3="Median is MORE accurate when an outlier exists  ✓"
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: FREQUENCY DENOMINATOR"
            line1="Divide ∑(x · f) by TOTAL FREQUENCY (∑f)"
            line2="NEVER divide by the number of rows in the table!"
          />
        </BoardFrame>
      );

    case 'u3-l3':
      return (
        <BoardFrame title="3-3 Pie Charts (360°)" subtitle="Central Angles & Percentages">
          <ToneBox
            x={12}
            y={48}
            w={190}
            h={76}
            tone="rule"
            badge="RULE: CENTRAL ANGLE"
            line1="From Value: (Part ÷ Total) × 360°"
            line2="From %: (Percent ÷ 100) × 360°"
            line3="Full Circle = 360° = 100%"
            mono
          />
          {/* Mini Pie Chart */}
          <rect x="210" y="48" width="138" height="76" rx="10" fill={C.moveFill} stroke={C.moveStroke} strokeWidth="1.5" />
          <circle cx="250" cy="86" r="28" fill="#BAE6FD" stroke={C.moveStroke} strokeWidth="1.6" />
          <path d="M 250 86 L 250 58 A 28 28 0 0 1 278 86 Z" fill="#10B981" fillOpacity="0.7" stroke={C.ruleStroke} strokeWidth="1.4" />
          <text x="263" y="79" textAnchor="middle" fontFamily={MONO} fontSize="8" fontWeight="800" fill="#FFFFFF">90°</text>
          <text x="313" y="73" textAnchor="middle" fontFamily={MONO} fontSize="8.8" fontWeight="700" fill={C.moveInk}>50% = 180°</text>
          <text x="313" y="88" textAnchor="middle" fontFamily={MONO} fontSize="8.8" fontWeight="700" fill={C.ruleInk}>25% = 90°</text>
          <text x="313" y="103" textAnchor="middle" fontFamily={MONO} fontSize="8.8" fontWeight="700" fill={C.watchInk}>10% = 36°</text>

          <ToneBox
            x={12}
            y={132}
            w={336}
            h={72}
            tone="watch"
            badge="WATCH: REVERSE (ANGLE → PERCENT OR VALUE)"
            line1="Percent = (Central Angle ÷ 360°) × 100%"
            line2="Example: 72° → (72 ÷ 360) × 100% = 20%  ✓"
            line3="Value = (Angle ÷ 360°) × Total"
            mono
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: ALWAYS VERIFY 360° CHECKSUM"
            line1="Sum of ALL central angles MUST equal 360° exactly!"
            line2="Sum of ALL percentages MUST equal 100%!"
          />
        </BoardFrame>
      );

    /* =========================== UNIT 4 =========================== */
    case 'u4-l1':
      return (
        <BoardFrame title="4-1 Angle Types & Relations" subtitle="Complementary, Supplementary, VOA & 360°">
          <ToneBox
            x={12}
            y={46}
            w={336}
            h={54}
            tone="move"
            badge="MOVE: 6 ANGLE TYPES BY MEASURE"
            line1="Zero 0° | Acute (0°–90°) | Right 90° | Obtuse (90°–180°)"
            line2="Straight 180° | Reflex (180°–360°)  →  Reflex = 360° − x"
          />
          <ToneBox
            x={12}
            y={108}
            w={164}
            h={48}
            tone="rule"
            badge="COMPLEMENTARY"
            line1="Sum = 90°  (C → Corner)"
            mono
          />
          <ToneBox
            x={184}
            y={108}
            w={164}
            h={48}
            tone="rule"
            badge="SUPPLEMENTARY"
            line1="Sum = 180°  (S → Straight)"
            mono
          />
          <ToneBox
            x={12}
            y={162}
            w={164}
            h={46}
            tone="watch"
            badge="VERTICALLY OPPOSITE"
            line1="X-shape → EQUAL! (=)"
            mono
          />
          <ToneBox
            x={184}
            y={162}
            w={164}
            h={46}
            tone="watch"
            badge="AROUND A POINT"
            line1="Accumulative Sum = 360°"
            mono
          />
          <ToneBox
            x={12}
            y={214}
            w={336}
            h={60}
            tone="trap"
            badge="EXAM TRAP: C (90°) vs S (180°) & BISECTOR"
            line1="Don't swap Complementary (90°) and Supplementary (180°)!"
            line2="Angle Bisector splits an angle into 2 EQUAL halves."
          />
        </BoardFrame>
      );

    case 'u4-l2':
      return (
        <BoardFrame title="4-2 Parallelism: Z, F & U" subtitle="Transversal Angles & M-Shape Beak Proof">
          {/* Z card */}
          <rect x="12" y="48" width="106" height="90" rx="10" fill={C.ruleFill} stroke={C.ruleStroke} strokeWidth="1.6" />
          <text x="65" y="63" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="800" fill={C.ruleStroke}>Z: ALTERNATE</text>
          <path d="M 30 76 L 96 76 L 34 114 L 100 114" fill="none" stroke={C.ruleInk} strokeWidth="2.4" />
          <text x="65" y="130" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fontWeight="800" fill={C.ruleInk}>EQUAL (=)</text>

          {/* F card */}
          <rect x="127" y="48" width="106" height="90" rx="10" fill={C.ruleFill} stroke={C.ruleStroke} strokeWidth="1.6" />
          <text x="180" y="63" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="800" fill={C.ruleStroke}>F: CORRESP.</text>
          <path d="M 152 116 L 152 74 L 208 74 M 152 96 L 208 96" fill="none" stroke={C.ruleInk} strokeWidth="2.4" />
          <text x="180" y="130" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fontWeight="800" fill={C.ruleInk}>EQUAL (=)</text>

          {/* U card */}
          <rect x="242" y="48" width="106" height="90" rx="10" fill={C.watchFill} stroke={C.watchStroke} strokeWidth="1.6" />
          <text x="295" y="63" textAnchor="middle" fontFamily={FONT} fontSize="8.5" fontWeight="800" fill={C.watchStroke}>U: CO-INTERIOR</text>
          <path d="M 322 76 L 268 76 L 268 114 L 322 114" fill="none" stroke={C.watchInk} strokeWidth="2.4" />
          <text x="295" y="130" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fontWeight="800" fill={C.watchInk}>SUM = 180°</text>

          {/* Beak Proof */}
          <ToneBox
            x={12}
            y={146}
            w={336}
            h={60}
            tone="move"
            badge="MOVE: M-SHAPE (BEAK) PROOF TRICK"
            line1="Draw an Auxiliary Parallel Line through the middle vertex!"
            line2="Splits into 2 Z's or 2 U's → Add the two parts  ✓"
          />
          <ToneBox
            x={12}
            y={214}
            w={336}
            h={60}
            tone="trap"
            badge="EXAM TRAP: U-ANGLES ARE NOT EQUAL!"
            line1="Z (Alternate) & F (Corresponding) → EQUAL"
            line2="U (Same-Side Interior) → SUPPLEMENTARY (180° − angle)!"
          />
        </BoardFrame>
      );

    case 'u4-l3':
      return (
        <BoardFrame title="4-3 Triangle Rules" subtitle="180° Sum, Exterior Angle & Inequality">
          <ToneBox
            x={12}
            y={48}
            w={158}
            h={74}
            tone="rule"
            badge="RULE 1: INTERIOR SUM"
            line1="∠A + ∠B + ∠C = 180°"
            line2="3rd angle = 180° − (A + B)"
            mono
          />
          <ToneBox
            x={178}
            y={48}
            w={170}
            h={74}
            tone="rule"
            badge="RULE 2: EXTERIOR ANGLE"
            line1="Exterior = Sum of 2"
            line2="Remote Interior Angles"
            line3="e.g. 50° + 70° = 120°  ✓"
          />
          <ToneBox
            x={12}
            y={130}
            w={170}
            h={74}
            tone="move"
            badge="MOVE: TRIANGLE INEQUALITY"
            line1="Sum of 2 smaller sides"
            line2="MUST be > 3rd side"
            line3="a + b > c  (strictly >)"
            mono
          />
          <ToneBox
            x={190}
            y={130}
            w={158}
            h={74}
            tone="watch"
            badge="WATCH: 3RD SIDE RANGE"
            line1="(Diff) < 3rd < (Sum)"
            line2="Sides 3 & 5:"
            line3="2 < 3rd < 8  (Max int = 7)"
            mono
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: EQUAL IS NOT ENOUGH!"
            line1="Sides 3, 4, 7 → 3 + 4 = 7 (NOT > 7) → CANNOT form triangle!"
            line2="Exterior angle skips the adjacent angle inside!"
          />
        </BoardFrame>
      );

    case 'u4-l4':
      return (
        <BoardFrame title="4-4 Quadrilaterals Family" subtitle="360° Sum & Special Parallelograms">
          <ToneBox
            x={12}
            y={46}
            w={336}
            h={54}
            tone="move"
            badge="PARENT: PARALLELOGRAM (SUM OF ANGLES = 360°)"
            line1="Opp. sides ∥ & =  |  Opp. ∠ =  |  Consecutive ∠ = 180°"
            line2="Diagonals BISECT each other"
          />
          {/* Arrows down to 3 children */}
          <line x1="66" y1="100" x2="66" y2="114" stroke={C.ruleStroke} strokeWidth="1.8" markerEnd="url(#arr-green)" />
          <line x1="180" y1="100" x2="180" y2="114" stroke={C.ruleStroke} strokeWidth="1.8" markerEnd="url(#arr-green)" />
          <line x1="294" y1="100" x2="294" y2="114" stroke={C.ruleStroke} strokeWidth="1.8" markerEnd="url(#arr-green)" />

          <ToneBox
            x={12}
            y={116}
            w={106}
            h={88}
            tone="rule"
            badge="RECTANGLE"
            line1="All ∠ = 90°"
            line2="Diagonals:"
            line3="EQUAL (=)"
          />
          <ToneBox
            x={127}
            y={116}
            w={106}
            h={88}
            tone="rule"
            badge="RHOMBUS"
            line1="All sides ="
            line2="Diagonals:"
            line3="PERP. (⊥)"
          />
          <ToneBox
            x={242}
            y={116}
            w={106}
            h={88}
            tone="watch"
            badge="SQUARE (ALL!)"
            line1="Sides = & ∠90°"
            line2="Diagonals:"
            line3="= & ⊥ (45°)"
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: DIAGONALS & TRAPEZIUM"
            line1="Trapezium has ONLY 1 pair of parallel sides!"
            line2="Rectangle diag ≠ ⊥  |  Rhombus diag ≠ equal!"
          />
        </BoardFrame>
      );

    case 'u4-l5':
      return (
        <BoardFrame title="4-5 Polygons & Symmetry" subtitle="Interior/Exterior Angles & Axes Count">
          <ToneBox
            x={12}
            y={46}
            w={164}
            h={72}
            tone="rule"
            badge="RULE: INTERIOR SUM"
            line1="Sum = (n − 2) × 180°"
            line2="Pentagon (5) = 540°"
            line3="Hexagon (6) = 720°"
            mono
          />
          <ToneBox
            x={184}
            y={46}
            w={164}
            h={72}
            tone="rule"
            badge="RULE: REGULAR POLYGON"
            line1="Ext. ∠ = 360° ÷ n"
            line2="Sides n = 360° ÷ Ext. ∠"
            line3="Int. ∠ = 180° − Ext. ∠"
            mono
          />
          <ToneBox
            x={12}
            y={126}
            w={336}
            h={78}
            tone="watch"
            badge="WATCH: AXES OF SYMMETRY CHEAT SHEET"
            line1="Parallelogram = 0  |  Isosceles △ = 1  |  Equilateral △ = 3"
            line2="Rectangle = 2  |  Rhombus = 2  |  Square = 4"
            line3="Regular n-gon = n axes  (Regular Hexagon = 6)"
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: CONVEX vs CONCAVE & PARALLELOGRAM"
            line1="Concave polygon has at least ONE reflex angle (> 180°)"
            line2="Parallelogram has ZERO (0) axes of symmetry — NOT 2!"
          />
        </BoardFrame>
      );

    case 'u4-l6':
    default:
      return (
        <BoardFrame title="4-6 Coordinates & Midpoint" subtitle="Quadrants, Projections & 4th Vertex">
          {/* Quadrant Grid */}
          <rect x="12" y="48" width="154" height="82" rx="10" fill={C.moveFill} stroke={C.moveStroke} strokeWidth="1.5" />
          <line x1="89" y1="54" x2="89" y2="124" stroke={C.ink} strokeWidth="1.4" />
          <line x1="22" y1="89" x2="156" y2="89" stroke={C.ink} strokeWidth="1.4" />
          <text x="122" y="72" textAnchor="middle" fontFamily={MONO} fontSize="9.2" fontWeight="800" fill={C.ruleInk}>Q1 (+,+)</text>
          <text x="54" y="72" textAnchor="middle" fontFamily={MONO} fontSize="9.2" fontWeight="800" fill={C.moveInk}>Q2 (−,+)</text>
          <text x="54" y="110" textAnchor="middle" fontFamily={MONO} fontSize="9.2" fontWeight="800" fill={C.watchInk}>Q3 (−,−)</text>
          <text x="122" y="110" textAnchor="middle" fontFamily={MONO} fontSize="9.2" fontWeight="800" fill={C.trapInk}>Q4 (+,−)</text>

          <ToneBox
            x={174}
            y={48}
            w={174}
            h={82}
            tone="rule"
            badge="RULE: MIDPOINT FORMULA"
            line1="M = ( (x₁+x₂)/2 , (y₁+y₂)/2 )"
            line2="4th Vertex of ABCD:"
            line3="D = A + C − B"
            mono
          />
          <ToneBox
            x={12}
            y={138}
            w={336}
            h={66}
            tone="watch"
            badge="WATCH: AXES & PROJECTIONS"
            line1="On X-axis → y = 0  |  Proj. of (a, b) on X-axis = (a, 0)"
            line2="On Y-axis → x = 0  |  Proj. of (a, b) on Y-axis = (0, b)"
            mono
          />
          <ToneBox
            x={12}
            y={212}
            w={336}
            h={62}
            tone="trap"
            badge="EXAM TRAP: ADD IN MIDPOINT & AXIS SWAP"
            line1="Midpoint uses PLUS (+) between coordinates, NEVER minus!"
            line2="Point on Y-axis means x = 0 (NOT y = 0)!"
          />
        </BoardFrame>
      );
  }
}

export function getMathWhiteboardMeta(lessonId: string): MathWhiteboardMeta {
  return MATH_WHITEBOARD_META[lessonId] ?? MATH_WHITEBOARD_META['u1-l1'];
}

interface MathWhiteboardCardProps {
  lessonId: string;
  isListening: boolean;
  isLoadingAudio: boolean;
  isTapToPlay: boolean;
  onListenWalkthrough: () => void;
}

export const MathWhiteboardCard: React.FC<MathWhiteboardCardProps> = ({
  lessonId,
  isListening,
  isLoadingAudio,
  isTapToPlay,
  onListenWalkthrough,
}) => {
  const [zoomOpen, setZoomOpen] = useState(false);
  const meta = getMathWhiteboardMeta(lessonId);

  return (
    <>
      <div className="rounded-2xl border-2 border-[var(--brand-primary)]/35 bg-[var(--bg-surface)] overflow-hidden shadow-xs">
        {/* Whiteboard SVG Stage with non-overlapping top-right Zoom */}
        <div className="relative bg-white p-1 border-b border-[var(--border-hairline)]">
          <div
            onClick={() => {
              playTapSfx();
              setZoomOpen(true);
            }}
            className="cursor-zoom-in"
          >
            {renderWhiteboardSvg(lessonId)}
          </div>
          <button
            type="button"
            dir="ltr"
            onClick={() => {
              playTapSfx();
              setZoomOpen(true);
            }}
            aria-label="Zoom whiteboard"
            className="absolute top-2 right-2 min-h-[26px] px-2 rounded-lg bg-slate-900/85 text-white text-[10px] font-bold flex items-center gap-1 shadow-sm tap-tactile"
          >
            <ZoomIn className="w-3 h-3" />
            Zoom
          </button>
        </div>

        {/* Compact 4-Color Semantic Legend */}
        <div
          dir="ltr"
          className="px-2.5 py-1.5 bg-[var(--bg-subtle)]/70 border-b border-[var(--border-hairline)] grid grid-cols-4 gap-1 text-[9.5px] font-extrabold"
        >
          <span className="flex items-center justify-center gap-1 text-[#991B1B] dark:text-[#FCA5A5]">
            <span className="w-2 h-2 rounded-full bg-[#EF4444] shrink-0" />
            Trap
          </span>
          <span className="flex items-center justify-center gap-1 text-[#075985] dark:text-[#7DD3FC]">
            <span className="w-2 h-2 rounded-full bg-[#0284C7] shrink-0" />
            Move
          </span>
          <span className="flex items-center justify-center gap-1 text-[#065F46] dark:text-[#6EE7B7]">
            <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
            Rule
          </span>
          <span className="flex items-center justify-center gap-1 text-[#92400E] dark:text-[#FCD34D]">
            <span className="w-2 h-2 rounded-full bg-[#D9822B] shrink-0" />
            Watch
          </span>
        </div>

        {/* Dedicated Listen to Whiteboard Action Row */}
        <div className="p-2.5 flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold text-[var(--ink-secondary)] leading-snug">
            نورا بتشرحلك السبورة الملونة دي لون بلون + فخاخ الامتحان
          </p>
          <button
            type="button"
            dir="ltr"
            onClick={onListenWalkthrough}
            className={`shrink-0 min-h-[38px] px-3 rounded-xl text-[11px] font-extrabold flex items-center gap-1.5 tap-tactile ${
              isListening
                ? 'bg-[var(--brand-rose)] text-white'
                : 'bg-[var(--brand-primary)] text-white shadow-xs'
            }`}
          >
            {isLoadingAudio ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Volume2 className={`w-3.5 h-3.5 ${isListening ? 'animate-pulse' : ''}`} />
            )}
            <span>
              {isTapToPlay
                ? '▶ Tap to Play'
                : isLoadingAudio
                  ? 'Loading...'
                  : isListening
                    ? 'Stop'
                    : 'Listen to Whiteboard'}
            </span>
          </button>
        </div>
      </div>

      {/* Full-Screen Zoom Lightbox */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={meta.titleEn}
          onClick={() => {
            playTapSfx();
            setZoomOpen(false);
          }}
          className="fixed inset-0 z-[75] bg-black/82 backdrop-blur-xs flex flex-col items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92dvh] rounded-3xl bg-white dark:bg-[#1C1830] p-3 sm:p-4 shadow-2xl flex flex-col gap-2.5 overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2" dir="ltr">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-[var(--ink-primary)] truncate">
                  {meta.titleEn}
                </p>
                <p className="text-[10px] font-semibold text-[var(--ink-secondary)]">
                  {meta.subtitleEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  setZoomOpen(false);
                }}
                aria-label="Close whiteboard zoom"
                className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] text-xs font-bold flex items-center justify-center gap-1 shrink-0 tap-tactile"
              >
                <X className="w-4 h-4" />
                Close
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-auto rounded-2xl bg-white p-1.5 border border-[var(--border-hairline)]">
              {renderWhiteboardSvg(lessonId)}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
