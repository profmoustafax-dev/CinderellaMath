import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MessageCircleHeart, Send, ShieldAlert, Volume2, X } from 'lucide-react';
import { useEngineStore } from '../store/useEngineStore';
import {
  askNoraTutor,
  collectCoachTelemetry,
  type AskNoraReply,
} from '../adaptive/aiCoach';
import { audioArbitrator, type ActiveAudioState } from '../audio/AudioArbitrator';
import { playTapSfx } from '../audio/sfx';
import { VoiceInputButton } from '../exam/VoiceInputButton';
import { SpeedPillBar } from './SpeedPillBar';

interface ChatMessage {
  id: string;
  role: 'user' | 'nora';
  text: string;
  reply?: AskNoraReply;
}

const STUDY_STARTERS = [
  'اشرحيلي تاني بمثال أرقام أسهل',
  'الزراير اللي قدامي بتعمل إيه؟',
  'إيه الفخ اللي بيجي في الامتحان هنا؟',
];

const EXAM_STARTERS = [
  'إزاي أكتب كسر أو زاوية على الكيبورد؟',
  'إزاي أتنقل بين أسئلة الامتحان؟',
  'إيه اللي بيحصل لما أدوس Submit؟',
];

/**
 * Splits Arabic text containing Latin/Math English exam terms into clean isolated
 * `<bdi dir="ltr" lang="en" translate="no">` pills so BiDi never scrambles.
 */
function renderBilingualText(text: string): React.ReactNode {
  const parts = text.split(/([A-Za-z][A-Za-z0-9\s\-+×÷=()°/.,|²³%<>:∈∉⊂⊄∪∩∅∥⊥∠△]*[A-Za-z0-9°%)])/g);
  return parts.map((seg, i) => {
    if (/[A-Za-z]{2,}/.test(seg)) {
      return (
        <bdi
          key={i}
          dir="ltr"
          lang="en"
          translate="no"
          className="inline-block mx-0.5 px-1.5 py-0.5 rounded-md bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-extrabold text-[11.5px] leading-snug"
        >
          {seg.trim()}
        </bdi>
      );
    }
    return <React.Fragment key={i}>{seg}</React.Fragment>;
  });
}

function collectVisibleControlLabels(): string[] {
  if (typeof document === 'undefined') return [];
  const btns = Array.from(document.querySelectorAll<HTMLElement>('button[data-guide], button[aria-label]'));
  const labels: string[] = [];
  for (const b of btns) {
    const txt = (b.textContent || b.getAttribute('aria-label') || '').trim();
    if (txt && txt.length <= 40 && !labels.includes(txt)) {
      labels.push(txt);
      if (labels.length >= 10) break;
    }
  }
  return labels;
}

export const AskNoraSheet: React.FC<{ isExamMode?: boolean }> = ({ isExamMode = false }) => {
  const {
    askNoraOpen,
    setAskNoraOpen,
    manifest,
    snapshot,
    kcGraph,
    route,
    activeScreenContext,
    showToast,
  } = useEngineStore();

  const [input, setInput] = useState('');
  const [micLang, setMicLang] = useState<'ar' | 'en'>('ar');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [audioState, setAudioState] = useState<ActiveAudioState>({
    channel: null,
    captionAr: null,
    isLoading: false,
    isPlaying: false,
    readyToTapPlay: false,
    isTranscriptFallback: false,
    playbackMode: null,
    progress: 0,
    playbackRate: audioArbitrator.getPlaybackRate(),
  });

  useEffect(() => audioArbitrator.subscribe(setAudioState), []);

  useEffect(() => {
    if (!audioState.isPlaying && !audioState.isLoading && !audioState.readyToTapPlay) {
      setSpeakingMsgId(null);
    }
  }, [audioState.isPlaying, audioState.isLoading, audioState.readyToTapPlay]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  if (!askNoraOpen) return null;

  const starters = isExamMode ? EXAM_STARTERS : STUDY_STARTERS;

  const handleSend = async (rawQuestion?: string) => {
    const q = (rawQuestion ?? input).trim();
    if (!q || loading) return;
    playTapSfx();
    setInput('');

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const telemetry = collectCoachTelemetry(snapshot, kcGraph, manifest);
      const reply = await askNoraTutor({
        subjectId: manifest?.subjectId ?? 'math-prep1',
        question: q,
        currentRoute: route,
        activeLessonId: activeScreenContext.lessonId,
        activeLessonTitle: activeScreenContext.lessonTitle,
        activeCardTitle: activeScreenContext.cardTitle,
        activeAudioScript: activeScreenContext.audioScript,
        visibleControls: collectVisibleControlLabels(),
        isOfficialExam: isExamMode,
        telemetry,
      });

      const noraMsg: ChatMessage = {
        id: `n-${Date.now()}`,
        role: 'nora',
        text: reply.replyAr,
        reply,
      };
      setMessages((prev) => [...prev, noraMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleListenReply = (msg: ChatMessage) => {
    playTapSfx();
    const isSame = speakingMsgId === msg.id;
    if (isSame && audioState.readyToTapPlay) {
      void audioArbitrator.resumePendingPlayback();
      return;
    }
    if (isSame && (audioState.isPlaying || audioState.isLoading)) {
      audioArbitrator.stopAll();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    const speakText = msg.reply?.speakableScriptAr || msg.text;
    void audioArbitrator.speakTextAr(speakText, { allowInExam: isExamMode });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ask Nora"
      onClick={() => {
        playTapSfx();
        setAskNoraOpen(false);
      }}
      className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2.5 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[86dvh] rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0 bg-gradient-to-l from-[var(--brand-rose-soft)] to-transparent">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[var(--brand-rose)] text-white flex items-center justify-center shrink-0 shadow-xs">
              <MessageCircleHeart className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5" dir="ltr">
                <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">Ask Nora</h2>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[var(--bg-subtle)] text-[var(--brand-rose)]">
                  {isExamMode ? 'UI Guide Only' : 'Cairo Math Tutor'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--ink-secondary)] truncate">
                {activeScreenContext.lessonTitle && !isExamMode
                  ? `معاكي في درس: ${activeScreenContext.lessonTitle}`
                  : isExamMode
                    ? 'شرح الزراير والكيبورد بس أثناء الامتحان الرسمي'
                    : 'اسألي نورا بالصوت أو الكتابة عن أي خطوة أو مصطلح'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSfx();
              setAskNoraOpen(false);
            }}
            aria-label="Close Ask Nora"
            className="min-w-[40px] min-h-[40px] rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] flex items-center justify-center tap-tactile shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Hermetic Exam Mode Banner */}
        {isExamMode && (
          <div
            dir="ltr"
            className="px-3.5 py-2 bg-[var(--state-retry-soft)] border-b border-[var(--state-retry)]/30 flex items-center gap-2 text-[11px] font-extrabold text-[var(--ink-primary)] shrink-0"
          >
            <ShieldAlert className="w-4 h-4 text-[var(--state-retry)] shrink-0" />
            <span>Official Exam Mode — UI Guide Only (No math hints until Submit)</span>
          </div>
        )}

        {/* Speed Control Strip */}
        <div className="px-3.5 py-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[10.5px] font-bold text-[var(--ink-secondary)]">سرعة صوت نورا:</span>
          <SpeedPillBar currentRate={audioState.playbackRate} compact />
        </div>

        {/* Chat History + Starter Chips */}
        <div ref={scrollRef} className="flex-1 min-h-[180px] overflow-y-auto p-3.5 space-y-3">
          {messages.length === 0 && (
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[var(--brand-primary-soft)]/50 border border-[var(--brand-primary)]/20 p-3 text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                {isExamMode
                  ? 'أهلاً يا سندريلا! إحنا دلوقتي جوه الامتحان الرسمي، فهساعدك بس في استخدام الزراير والكيبورد وتكبير الرسومات عشان تختبري نفسك صح. اسأليني أي سؤال عن الشاشة!'
                  : 'أهلاً يا سندريلا! أنا نورا معاكي خطوة بخطوة. اسأليني عن أي مسألة أو مصطلح إنجليزي أو فخ امتحان، أو اختاري سؤال سريع من تحت:'}
              </div>

              <div className="flex flex-col gap-1.5">
                {starters.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void handleSend(chip)}
                    className="w-full text-start min-h-[42px] px-3 py-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--brand-primary-soft)]/60 border border-[var(--border-hairline)] text-xs font-bold text-[var(--ink-primary)] tap-tactile"
                  >
                    ✨ {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-[var(--brand-primary)] text-white px-3.5 py-2 text-xs sm:text-sm font-semibold leading-relaxed">
                    {msg.text}
                  </div>
                </div>
              );
            }

            const isThisSpeaking = speakingMsgId === msg.id && audioState.isPlaying;
            const isThisLoading = speakingMsgId === msg.id && audioState.isLoading;
            const isThisTap = speakingMsgId === msg.id && audioState.readyToTapPlay;

            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2" dir="ltr">
                    <span className="text-[10.5px] font-extrabold text-[var(--brand-rose)]">
                      Nora {msg.reply?.source === 'gemini-live' ? '✨' : '· Offline Guide'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleListenReply(msg)}
                      className="min-h-[30px] px-2.5 rounded-lg bg-[var(--brand-primary)] text-white text-[10.5px] font-bold flex items-center gap-1 tap-tactile"
                    >
                      {isThisLoading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Volume2 className={`w-3 h-3 ${isThisSpeaking ? 'animate-pulse' : ''}`} />
                      )}
                      {isThisTap
                        ? '▶ Tap to Play'
                        : isThisLoading
                          ? 'Loading...'
                          : isThisSpeaking
                            ? 'Stop'
                            : 'Listen'}
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                    {renderBilingualText(msg.text)}
                  </p>

                  {msg.reply && msg.reply.englishTerms.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--border-hairline)]">
                      {msg.reply.englishTerms.map((t, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (isExamMode) return;
                            playTapSfx();
                            void audioArbitrator.playTermPronunciation(t.termEn);
                          }}
                          className="px-2 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--brand-primary)]/25 text-[10.5px] font-bold text-[var(--ink-primary)] flex items-center gap-1 tap-tactile"
                        >
                          <bdi dir="ltr" lang="en" translate="no" className="text-[var(--brand-primary)] font-extrabold">
                            {t.termEn}
                          </bdi>
                          <span className="text-[var(--ink-secondary)]">· {t.meaningAr}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex justify-end">
              <div className="rounded-2xl bg-[var(--bg-subtle)] px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-[var(--ink-secondary)]">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--brand-rose)]" />
                <span>نورا بتفكّر وتجهّزلك الشرح...</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Input + Voice Dictation Row */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="p-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0 space-y-1.5"
        >
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isExamMode ? 'اسألي عن زرار أو كيبورد الامتحان...' : 'اسألي نورا بالعربي أو الإنجليزي...'}
              className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-xs sm:text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-secondary)] focus:outline-none focus:border-[var(--brand-primary)]"
            />
            <button
              type="button"
              dir="ltr"
              onClick={() => {
                playTapSfx();
                setMicLang((l) => (l === 'ar' ? 'en' : 'ar'));
              }}
              aria-label="Switch voice language"
              title="Voice language (AR / EN)"
              className="min-h-[42px] px-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[10px] font-extrabold text-[var(--ink-secondary)] shrink-0 tap-tactile"
            >
              {micLang === 'ar' ? 'AR' : 'EN'}
            </button>
            <VoiceInputButton
              language={micLang}
              compact
              disabled={loading}
              promptHint="Prep 1 Mathematics in Cairo Egyptian Arabic and English: Proportion, Ratio, Scale Drawing, Rational Numbers, Algebraic Expression, Like Terms, Linear Equation, Mean, Median, Pie Chart, Supplementary, Complementary, Parallel, Polygon."
              onTranscript={(spoken) => setInput((prev) => (prev ? `${prev} ${spoken}` : spoken))}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send question"
              className="min-w-[42px] min-h-[42px] rounded-xl bg-[var(--brand-rose)] text-white flex items-center justify-center disabled:opacity-45 shrink-0 tap-tactile"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
