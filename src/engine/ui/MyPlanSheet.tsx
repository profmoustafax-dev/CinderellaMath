import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  Volume2,
  X,
} from 'lucide-react';
import { useEngineStore } from '../store/useEngineStore';
import { audioArbitrator, type ActiveAudioState } from '../audio/AudioArbitrator';
import { playTapSfx } from '../audio/sfx';
import { SpeedPillBar } from './SpeedPillBar';

export const MyPlanSheet: React.FC = () => {
  const {
    myPlanOpen,
    setMyPlanOpen,
    setAiCoachOpen,
    dailyPlan,
    dailyPlanLoading,
    fetchDailyPlan,
    navigate,
  } = useEngineStore();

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

  if (!myPlanOpen || !dailyPlan) return null;

  const isListening = audioState.channel === 'guide' && audioState.isPlaying;
  const isLoadingVoice = audioState.channel === 'guide' && audioState.isLoading;
  const isTapToPlay = audioState.channel === 'guide' && audioState.readyToTapPlay;

  const handleListenSummary = () => {
    playTapSfx();
    if (isTapToPlay) {
      void audioArbitrator.resumePendingPlayback();
      return;
    }
    if (isListening || isLoadingVoice) {
      audioArbitrator.stopAll();
      return;
    }
    void audioArbitrator.speakTextAr(`${dailyPlan.headlineAr}. ${dailyPlan.speakableSummaryAr}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="My Plan"
      onClick={() => {
        playTapSfx();
        setMyPlanOpen(false);
      }}
      className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-2.5 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[86dvh] rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0 bg-gradient-to-l from-[var(--brand-primary-soft)] to-transparent">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[var(--brand-primary)] text-white flex items-center justify-center shrink-0 shadow-xs">
              <CalendarCheck2 className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5" dir="ltr">
                <h2 className="text-sm font-extrabold text-[var(--ink-primary)]">My Plan</h2>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[var(--bg-subtle)] text-[var(--brand-primary)]">
                  {dailyPlanLoading
                    ? 'Updating...'
                    : dailyPlan.source === 'gemini-live'
                      ? 'Live AI Plan'
                      : 'Smart Offline Plan'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--ink-secondary)]">
                خطة نورا اليومية: مراجعة نقط الضعف + درس جديد + استعداد للامتحان
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0" dir="ltr">
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                void fetchDailyPlan({ force: true });
              }}
              aria-label="Refresh Plan"
              title="Refresh Plan"
              className="min-w-[38px] min-h-[38px] rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-secondary)] flex items-center justify-center tap-tactile"
            >
              <RefreshCw className={`w-4 h-4 ${dailyPlanLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSfx();
                setMyPlanOpen(false);
              }}
              aria-label="Close My Plan"
              className="min-w-[38px] min-h-[38px] rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] flex items-center justify-center tap-tactile"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
          {/* Nora's Warm Summary + Listen + Speed Pill */}
          <div className="rounded-2xl bg-[var(--brand-primary-soft)]/55 border border-[var(--brand-primary)]/25 p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-extrabold text-[var(--ink-primary)] leading-snug">
                {dailyPlan.headlineAr}
              </p>
              <button
                type="button"
                dir="ltr"
                onClick={handleListenSummary}
                className="shrink-0 min-h-[34px] px-2.5 rounded-xl bg-[var(--brand-primary)] text-white text-[11px] font-bold flex items-center gap-1 tap-tactile"
              >
                {isLoadingVoice ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Volume2 className={`w-3.5 h-3.5 ${isListening ? 'animate-pulse' : ''}`} />
                )}
                {isTapToPlay ? '▶ Tap to Play' : isLoadingVoice ? 'Loading...' : isListening ? 'Stop' : 'Listen'}
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[var(--ink-primary)]/90 leading-relaxed">
              {dailyPlan.summaryAr}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[10.5px] font-bold text-[var(--ink-secondary)]">السرعة:</span>
              <SpeedPillBar currentRate={audioState.playbackRate} compact />
            </div>
          </div>

          {/* 3 Prioritized 1-Tap Start Missions */}
          <div className="space-y-2">
            <div className="text-[11px] font-extrabold text-[var(--ink-secondary)]" dir="ltr">
              Today&apos;s 3 Priority Missions
            </div>
            {dailyPlan.missions.map((m, idx) => {
              const Icon =
                m.kind === 'weak_review'
                  ? Target
                  : m.kind === 'new_lesson'
                    ? BookOpen
                    : ClipboardCheck;
              const badgeColor =
                m.kind === 'weak_review'
                  ? 'bg-[var(--state-retry-soft)] text-[var(--state-retry)]'
                  : m.kind === 'new_lesson'
                    ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                    : 'bg-[var(--state-mastery-soft)] text-[var(--state-mastery)]';
              const badgeLabel =
                m.kind === 'weak_review' ? 'Fix Weak Spot' : m.kind === 'new_lesson' ? 'Next Lesson' : 'Exam Prep';

              return (
                <div
                  key={`${m.route}-${idx}`}
                  className="rounded-2xl bg-[var(--bg-subtle)]/70 border border-[var(--border-hairline)] p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap" dir="ltr">
                      <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold inline-flex items-center gap-1 ${badgeColor}`}>
                        <Icon className="w-3 h-3" />
                        {badgeLabel}
                      </span>
                      <span className="text-[10px] font-bold text-[var(--ink-secondary)] tabular-nums">
                        ~{m.durationMin} min
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-extrabold text-[var(--ink-primary)] leading-snug">
                      {m.titleAr}
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)] leading-snug">
                      {m.reasonAr}
                    </div>
                  </div>

                  <button
                    type="button"
                    dir="ltr"
                    onClick={() => {
                      playTapSfx();
                      setMyPlanOpen(false);
                      navigate(m.route);
                    }}
                    className="shrink-0 min-h-[42px] px-3 rounded-xl bg-[var(--brand-primary)] text-white text-xs font-extrabold flex items-center gap-1 shadow-xs tap-tactile"
                  >
                    <span>Start</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer link to Deep AI Coach Diagnostics & Auto-Drills */}
        <div className="p-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] shrink-0">
          <button
            type="button"
            dir="ltr"
            onClick={() => {
              playTapSfx();
              setMyPlanOpen(false);
              setAiCoachOpen(true);
            }}
            className="w-full min-h-[44px] rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] text-xs font-extrabold flex items-center justify-center gap-1.5 tap-tactile"
          >
            <Sparkles className="w-4 h-4 text-[var(--brand-primary)]" />
            <span>Open Deep AI Coach &amp; Custom Drills</span>
          </button>
        </div>
      </div>
    </div>
  );
};
