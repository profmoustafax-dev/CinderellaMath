import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Headphones,
  Loader2,
  Palette,
  Volume2,
  X,
} from 'lucide-react';
import { Shell } from './Shell';
import { useEngineStore } from '../store/useEngineStore';
import { RichText } from '../bidi/RichText';
import { VisualAnchor } from '../visuals/VisualAnchor';
import { MathWhiteboardCard, getMathWhiteboardMeta } from '../visuals/MathWhiteboards';
import { SpeedPillBar } from './SpeedPillBar';
import { audioArbitrator, type ActiveAudioState } from '../audio/AudioArbitrator';
import { sfxEngine, playTapSfx } from '../audio/sfx';
import { ZoneErrorBoundary } from '../watchdog/Watchdog';
import type { AtomicCard } from '../types';

/**
 * Atomic Lesson Stage (v2.1)
 * - Keeps ALL 43 existing SVGs in VisualAnchor 100% untouched as the primary lesson visual!
 * - Upgrades `Another Way` to reveal a Color-Coded Annotated Exam Whiteboard (zoomable + Listen to Whiteboard)
 *   alongside the 2 pre-authored offline alternate explanations (Way 1 & Way 2).
 * - Adds brisk 1.15x default Speed Pill Bar (1.0x | 1.15x | 1.25x | 1.5x) inside audio controls.
 * - Syncs active lesson context into store so pinned `Ask Nora` is always 100% context-aware.
 */

interface LessonStageProps {
  unitId: string;
  lessonId: string;
}

export const LessonStage: React.FC<LessonStageProps> = ({ unitId, lessonId }) => {
  const {
    units,
    packBasePath,
    markCardCompleted,
    triggerAiCoach,
    navigate,
    openTermPopover,
    setActiveScreenContext,
  } = useEngineStore();

  const unit = units[unitId];
  const lesson = unit?.lessons.find((l) => l.lessonId === lessonId);
  const [cardIdx, setCardIdx] = useState(0);
  const [altStep, setAltStep] = useState<0 | 1 | 2>(0);
  const [anotherWayOpen, setAnotherWayOpen] = useState(false);
  const [anotherWayTab, setAnotherWayTab] = useState<'whiteboard' | 'alt1' | 'alt2'>('whiteboard');
  const [whiteboardAudioActive, setWhiteboardAudioActive] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [sliderVal, setSliderVal] = useState<number>(0);
  const [checkPassed, setCheckPassed] = useState(false);
  const [checkFeedback, setCheckFeedback] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);
  const microCheckRef = useRef<HTMLDivElement>(null);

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
      setWhiteboardAudioActive(false);
    }
  }, [audioState.isPlaying, audioState.isLoading, audioState.readyToTapPlay]);

  useEffect(() => {
    setCardIdx(0);
    setAltStep(0);
    setAnotherWayOpen(false);
    setAnotherWayTab('whiteboard');
  }, [lessonId]);

  const baseCard: AtomicCard | undefined = lesson?.cards[cardIdx];
  const activeCard: AtomicCard | undefined = (() => {
    if (!baseCard || !lesson) return undefined;
    if (altStep === 0) return baseCard;
    const altId = baseCard.altCardIds[altStep - 1];
    return lesson.altCards[altId] ?? baseCard;
  })();

  const altCard1 = baseCard && lesson ? lesson.altCards[baseCard.altCardIds[0]] : undefined;
  const altCard2 = baseCard && lesson ? lesson.altCards[baseCard.altCardIds[1]] : undefined;

  useEffect(() => {
    setSelectedChoice(null);
    setCheckPassed(false);
    setCheckFeedback(null);
    setShowTranscript(false);
    setWhiteboardAudioActive(false);
    setSliderVal(activeCard?.microCheck.min ?? 0);
    audioArbitrator.notifyCardEntered();
    audioArbitrator.stopAll();
  }, [activeCard?.cardId]);

  // Sync active lesson & card context to store so Ask Nora knows exactly what Cinderella is studying
  useEffect(() => {
    if (!lesson || !baseCard) return;
    const titlePlain = baseCard.title.map((s) => ('v' in s ? s.v : 'latex' in s ? s.latex : '')).join(' ');
    setActiveScreenContext({
      lessonId: lesson.lessonId,
      lessonTitle: lesson.officialTitleVerbatim,
      cardTitle: titlePlain.trim(),
      audioScript: baseCard.deepAudio.speechAr,
    });
  }, [lesson, baseCard, setActiveScreenContext]);

  if (!lesson || !activeCard || !baseCard) {
    return (
      <Shell
        title="Lesson Unavailable"
        showBack
        centerContent
        stageKey="lesson-missing"
        bottomZone={
          <button
            type="button"
            onClick={() => navigate('#/')}
            className="w-full min-h-[50px] rounded-2xl bg-[var(--brand-primary)] text-white font-bold text-sm"
          >
            Back Home
          </button>
        }
      >
        <p className="text-center text-sm text-[var(--ink-secondary)]">مش لاقيين الدرس ده دلوقتي يا سندريلا.</p>
      </Shell>
    );
  }

  const isDeepPlaying = audioState.channel === 'deep' && audioState.isPlaying && !whiteboardAudioActive;
  const isDeepLoading = audioState.channel === 'deep' && audioState.isLoading && !whiteboardAudioActive;
  const isDeepReadyToTap = audioState.channel === 'deep' && audioState.readyToTapPlay && !whiteboardAudioActive;

  const isWbPlaying = audioState.channel === 'deep' && audioState.isPlaying && whiteboardAudioActive;
  const isWbLoading = audioState.channel === 'deep' && audioState.isLoading && whiteboardAudioActive;
  const isWbReadyToTap = audioState.channel === 'deep' && audioState.readyToTapPlay && whiteboardAudioActive;

  const handlePlayDeepAudio = () => {
    sfxEngine.unlock();
    audioArbitrator.unlock();
    playTapSfx();
    if (isDeepReadyToTap) {
      void audioArbitrator.resumePendingPlayback();
      return;
    }
    if (isDeepPlaying || isDeepLoading) {
      audioArbitrator.stopAll();
      return;
    }
    setWhiteboardAudioActive(false);
    setShowTranscript(true);
    void audioArbitrator.playDeepExplanation({
      src: activeCard.deepAudio.src ? `${packBasePath}/${activeCard.deepAudio.src}` : undefined,
      durationSec: activeCard.deepAudio.durationSec,
      captionAr: 'شرح نورا الصوتي المفصّل',
      speechAr: activeCard.deepAudio.speechAr,
      transcript: activeCard.deepAudio.transcript,
    });
  };

  const handlePlayWhiteboardAudio = () => {
    sfxEngine.unlock();
    audioArbitrator.unlock();
    playTapSfx();
    if (isWbReadyToTap) {
      void audioArbitrator.resumePendingPlayback();
      return;
    }
    if (isWbPlaying || isWbLoading) {
      audioArbitrator.stopAll();
      setWhiteboardAudioActive(false);
      return;
    }
    const wbMeta = getMathWhiteboardMeta(lesson.lessonId);
    setWhiteboardAudioActive(true);
    void audioArbitrator.playDeepExplanation({
      durationSec: 90,
      captionAr: `شرح السبورة الملونة — ${wbMeta.titleEn}`,
      speechAr: wbMeta.walkthroughScriptAr,
      transcript: [{ t: 'ar', v: wbMeta.walkthroughScriptAr }],
    });
  };

  const handleToggleAnotherWay = () => {
    playTapSfx();
    setAnotherWayOpen((prev) => {
      const next = !prev;
      if (next) setAnotherWayTab('whiteboard');
      return next;
    });
  };

  const handleChoiceTap = (choiceId: string) => {
    playTapSfx();
    setSelectedChoice(choiceId);
    const ch = activeCard.microCheck.choices?.find((c) => c.id === choiceId);
    if (!ch) return;

    if (activeCard.microCheck.kind === 'confidence_wrap' || ch.isCorrect) {
      sfxEngine.playCorrect();
      setCheckPassed(true);
      setCheckFeedback(ch.feedbackAr ?? 'برافو عليكِ! الفكرة ثبتت صح.');
    } else {
      sfxEngine.playRetry();
      setCheckPassed(false);
      setCheckFeedback(
        ch.feedbackAr ?? 'قربتي جداً يا سندريلا! جربي الاختيار التاني أو اسمعي شرح نورا.'
      );
    }
  };

  const handleSliderSubmit = () => {
    playTapSfx();
    const target = activeCard.microCheck.targetValue ?? 0;
    if (Math.abs(sliderVal - target) <= 0.5) {
      sfxEngine.playCorrect();
      setCheckPassed(true);
      setCheckFeedback('مظبوط ١٠٠٪!');
    } else {
      sfxEngine.playRetry();
      setCheckFeedback('قربتي! حركي المؤشر شوية وجربي تاني.');
    }
  };

  const handlePrevious = () => {
    playTapSfx();
    if (cardIdx > 0) {
      setAltStep(0);
      setAnotherWayOpen(false);
      setCardIdx((i) => Math.max(0, i - 1));
    }
  };

  const handleNext = () => {
    playTapSfx();
    markCardCompleted(baseCard.cardId, lesson.lessonId, lesson.cards.length);
    if (cardIdx + 1 < lesson.cards.length) {
      setAltStep(0);
      setAnotherWayOpen(false);
      setCardIdx((i) => i + 1);
    } else {
      sfxEngine.playMastery();
      void triggerAiCoach('lesson_complete', { silent: true, mode: 'fast_nudge' });
      navigate(`#/practice/${lesson.lessonId}`);
    }
  };

  const compoundBadge = activeCard.compound
    ? activeCard.compound.role === 'OVERVIEW'
      ? 'Overview'
      : activeCard.compound.role === 'SYNTHESIS'
        ? 'Synthesis'
        : `Part ${activeCard.compound.index ?? 1}/${activeCard.compound.total}`
    : null;

  return (
    <Shell
      title={lesson.officialTitleVerbatim}
      subtitle={`p. ${activeCard.sourcePage} · Card ${cardIdx + 1}/${lesson.cards.length}${compoundBadge ? ` · ${compoundBadge}` : ''}`}
      showBack
      stageKey={`lesson-${activeCard.cardId}`}
      bottomZone={
        <div className="flex items-center gap-1.5" dir="ltr">
          <button
            type="button"
            disabled={cardIdx === 0}
            onClick={handlePrevious}
            aria-label="Previous Card"
            data-guide="ارجعي للكارت اللي قبله لو عايزة تراجعيه"
            className="min-h-[48px] px-3 rounded-2xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-bold text-xs flex items-center justify-center gap-1 border border-[var(--border-hairline)] tap-tactile disabled:opacity-40 shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="hidden xs:inline">Prev</span>
          </button>

          <button
            type="button"
            onClick={handleToggleAnotherWay}
            data-guide="افتحي السبورة الملونة للدرس (Exam Whiteboard) + طريقتين شرح أوفلاين"
            className={`min-h-[48px] px-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 border tap-tactile shrink-0 ${
              anotherWayOpen
                ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] border-[var(--brand-primary)]/40'
                : 'bg-[var(--bg-subtle)] text-[var(--ink-primary)] border-[var(--border-hairline)]'
            }`}
          >
            <Palette className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
            <span>Another Way</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            data-guide="روحي للكارت اللي بعده على طول"
            className={`flex-1 min-h-[48px] px-3 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 tap-tactile ${
              checkPassed
                ? 'bg-[var(--brand-primary)] text-white shadow-sm'
                : 'bg-[var(--brand-primary)]/85 text-white'
            }`}
          >
            <span>{cardIdx + 1 === lesson.cards.length ? 'Start Practice' : 'Next Card'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      }
    >
      <div className="w-full space-y-2">
        {/* Progress bar */}
        <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
          <div
            className="h-full bg-[var(--brand-primary)] transition-all duration-200"
            style={{ width: `${((cardIdx + 1) / lesson.cards.length) * 100}%` }}
          />
        </div>

        {/* Atomic Card Main Surface (ALL 43 existing SVGs untouched!) */}
        <div className="surface-card p-[var(--card-pad,0.78rem)] space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-[15px] sm:text-lg font-extrabold text-[var(--ink-primary)] text-balance leading-snug min-w-0">
              <RichText spans={activeCard.title} onTermTap={openTermPopover} />
            </h2>
            <button
              type="button"
              dir="ltr"
              onClick={handlePlayDeepAudio}
              data-guide="اسمعي شرح نورا العميق بالعامية المصرية مع مثال وتنبيه امتحان"
              className="shrink-0 min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-[var(--brand-primary)] text-white text-xs font-bold flex items-center gap-1.5 tap-tactile"
            >
              {isDeepLoading ? (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
              ) : (
                <Headphones className="w-4 h-4 shrink-0" />
              )}
              {isDeepReadyToTap
                ? '▶ Tap to Play'
                : isDeepLoading
                  ? 'Loading...'
                  : isDeepPlaying
                    ? 'Stop Audio'
                    : 'Listen'}
            </button>
          </div>

          <ZoneErrorBoundary zone="Visual" fallbackLabelAr="الرسم التوضيحي مش متاح مؤقتاً.">
            <VisualAnchor
              primitive={activeCard.visual.primitive}
              params={activeCard.visual.params}
              svgAsset={activeCard.visual.svgAsset}
              imageAsset={activeCard.visual.imageAsset}
              packBasePath={packBasePath}
              zoomable={activeCard.visual.zoomable}
              altAr={activeCard.visual.altAr}
            />
          </ZoneErrorBoundary>

          <p className="text-[13.5px] sm:text-[15px] text-[var(--ink-primary)] leading-relaxed">
            <RichText spans={activeCard.body} onTermTap={openTermPopover} />
          </p>
        </div>

        {/* Upgraded `Another Way` Panel: Color-Coded Exam Whiteboard + Offline Alternate Analogies */}
        {anotherWayOpen && (
          <div className="surface-card p-3 space-y-2.5 border-2 border-[var(--brand-primary)]/35">
            <div className="flex items-center justify-between gap-2" dir="ltr">
              <div className="inline-flex items-center rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setAnotherWayTab('whiteboard');
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-extrabold tap-tactile ${
                    anotherWayTab === 'whiteboard'
                      ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  Color Whiteboard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setAnotherWayTab('alt1');
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-extrabold tap-tactile ${
                    anotherWayTab === 'alt1'
                      ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  Way 1
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTapSfx();
                    setAnotherWayTab('alt2');
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-extrabold tap-tactile ${
                    anotherWayTab === 'alt2'
                      ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  Way 2
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTapSfx();
                  setAnotherWayOpen(false);
                }}
                aria-label="Close Another Way"
                className="min-w-[34px] min-h-[34px] rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)] flex items-center justify-center tap-tactile"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {anotherWayTab === 'whiteboard' && (
              <div className="space-y-2">
                <MathWhiteboardCard
                  lessonId={lesson.lessonId}
                  isListening={isWbPlaying}
                  isLoadingAudio={isWbLoading}
                  isTapToPlay={isWbReadyToTap}
                  onListenWalkthrough={handlePlayWhiteboardAudio}
                />
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-[10.5px] font-bold text-[var(--ink-secondary)]">سرعة صوت السبورة:</span>
                  <SpeedPillBar currentRate={audioState.playbackRate} compact />
                </div>
              </div>
            )}

            {anotherWayTab === 'alt1' && altCard1 && (
              <div className="rounded-2xl bg-[var(--bg-subtle)]/75 p-3 space-y-1.5">
                <h3 className="text-xs sm:text-sm font-extrabold text-[var(--brand-primary)]">
                  <RichText spans={altCard1.title} onTermTap={openTermPopover} />
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                  <RichText spans={altCard1.body} onTermTap={openTermPopover} />
                </p>
              </div>
            )}

            {anotherWayTab === 'alt2' && altCard2 && (
              <div className="rounded-2xl bg-[var(--bg-subtle)]/75 p-3 space-y-1.5">
                <h3 className="text-xs sm:text-sm font-extrabold text-[var(--brand-rose)]">
                  <RichText spans={altCard2.title} onTermTap={openTermPopover} />
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                  <RichText spans={altCard2.body} onTermTap={openTermPopover} />
                </p>
              </div>
            )}
          </div>
        )}

        {/* Mandatory Retrieval Micro-Check */}
        <div
          ref={microCheckRef}
          className="surface-card p-[var(--card-pad,0.75rem)] space-y-1.5 transition-all"
        >
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--brand-rose)]" dir="ltr">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Quick Check</span>
            </div>
            {checkPassed && (
              <span className="text-[11px] font-bold text-[var(--state-mastery)]" dir="ltr">
                Done ✓
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
            <RichText spans={activeCard.microCheck.prompt} onTermTap={openTermPopover} />
          </p>

          {activeCard.microCheck.kind === 'slider' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold tabular-nums" dir="ltr">
                <span>{activeCard.microCheck.min}</span>
                <span className="text-[var(--brand-primary)] text-base">
                  {sliderVal} {activeCard.microCheck.unit ?? ''}
                </span>
                <span>{activeCard.microCheck.max}</span>
              </div>
              <input
                type="range"
                min={activeCard.microCheck.min ?? 0}
                max={activeCard.microCheck.max ?? 10}
                value={sliderVal}
                onChange={(e) => setSliderVal(Number(e.target.value))}
                className="w-full accent-[var(--brand-primary)]"
              />
              <button
                type="button"
                dir="ltr"
                onClick={handleSliderSubmit}
                className="w-full min-h-[42px] rounded-xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-bold text-xs tap-tactile"
              >
                Check Value
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {(activeCard.microCheck.choices ?? []).map((ch) => {
                const isSel = selectedChoice === ch.id;
                const isOk = isSel && checkPassed;
                const isRetry = isSel && !checkPassed;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => handleChoiceTap(ch.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold text-center tap-tactile ${
                      isOk
                        ? 'bg-[var(--state-mastery-soft)] border-[var(--state-mastery)] text-[var(--ink-primary)]'
                        : isRetry
                          ? 'bg-[var(--state-retry-soft)] border-[var(--state-retry)] text-[var(--ink-primary)]'
                          : 'bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--ink-primary)]'
                    }`}
                  >
                    <RichText spans={ch.label} onTermTap={openTermPopover} />
                  </button>
                );
              })}
            </div>
          )}

          {checkFeedback && (
            <div
              className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2 ${
                checkPassed
                  ? 'bg-[var(--state-mastery-soft)] text-[var(--ink-primary)]'
                  : 'bg-[var(--state-retry-soft)] text-[var(--ink-primary)]'
              }`}
            >
              {checkPassed && <CheckCircle2 className="w-4 h-4 text-[var(--state-mastery)] shrink-0" />}
              <span>{checkFeedback}</span>
            </div>
          )}
        </div>
      </div>

      {/* Deep Audio + Speed Pill Bar + Synchronized Rich Transcript Bottom Sheet */}
      {showTranscript && (
        <div
          className="fixed inset-0 z-40 bg-black/45 flex items-end justify-center p-3"
          onClick={() => {
            audioArbitrator.stopAll();
            setShowTranscript(false);
          }}
        >
          <div
            className="surface-card w-full max-w-lg max-h-[82dvh] overflow-y-auto p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {isDeepLoading ? (
                  <Loader2 className="w-5 h-5 text-[var(--brand-primary)] shrink-0 animate-spin" />
                ) : (
                  <Volume2 className={`w-5 h-5 text-[var(--brand-primary)] shrink-0 ${isDeepPlaying ? 'animate-pulse' : ''}`} />
                )}
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--ink-primary)]" dir="ltr">Nora&apos;s Audio Guide</div>
                  <div className="text-[11px] text-[var(--ink-secondary)]">
                    {isDeepReadyToTap
                      ? 'الصوت جاهز — دوسي Tap to Play عشان يشتغل فوراً'
                      : isDeepLoading
                        ? 'بنجهّز صوت نورا بالعامية المصرية...'
                        : isDeepPlaying
                          ? audioState.playbackMode === 'static-m4a' ||
                            audioState.playbackMode === 'live-tts'
                            ? 'شغّال دلوقتي بصوت نورا بالعامية المصرية...'
                            : 'النص الكامل شغّال أوفلاين بدون إنترنت'
                          : 'دوسي Play عشان تسمعي الشرح تاني'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
                <button
                  type="button"
                  onClick={handlePlayDeepAudio}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--brand-primary)] text-white text-xs font-bold flex items-center gap-1.5 tap-tactile"
                >
                  {isDeepLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  {isDeepReadyToTap
                    ? '▶ Tap to Play'
                    : isDeepLoading
                      ? 'Loading...'
                      : isDeepPlaying
                        ? 'Pause'
                        : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioArbitrator.stopAll();
                    setShowTranscript(false);
                  }}
                  aria-label="Close transcript"
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-[var(--bg-subtle)] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Brisk 1.15x Default Speed Pill Bar */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[var(--ink-secondary)]">سرعة الشرح:</span>
              <SpeedPillBar currentRate={audioState.playbackRate} />
            </div>

            <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="h-full bg-[var(--brand-primary)] transition-all duration-150"
                style={{ width: `${Math.round(audioState.progress * 100)}%` }}
              />
            </div>

            <div className="rounded-2xl bg-[var(--bg-subtle)]/70 p-3 text-sm leading-relaxed text-[var(--ink-primary)]">
              <FileText className="w-4 h-4 text-[var(--brand-primary)] inline-block me-1.5" />
              <RichText spans={activeCard.deepAudio.transcript} onTermTap={openTermPopover} />
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
};
