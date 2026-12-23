import React from 'react';
import {
  audioArbitrator,
  PLAYBACK_SPEEDS,
  type PlaybackSpeed,
} from '../audio/AudioArbitrator';
import { playTapSfx } from '../audio/sfx';

interface SpeedPillBarProps {
  currentRate: PlaybackSpeed;
  compact?: boolean;
}

export const SpeedPillBar: React.FC<SpeedPillBarProps> = ({ currentRate, compact = false }) => {
  return (
    <div
      dir="ltr"
      role="group"
      aria-label="Audio playback speed"
      className="inline-flex items-center rounded-xl bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)] shrink-0"
    >
      {PLAYBACK_SPEEDS.map((speed) => {
        const active = currentRate === speed;
        const label = speed === 1 ? '1.0×' : speed === 1.5 ? '1.5×' : `${speed}×`;
        return (
          <button
            key={speed}
            type="button"
            onClick={() => {
              playTapSfx();
              audioArbitrator.setPlaybackRate(speed);
            }}
            aria-pressed={active}
            className={`${
              compact ? 'min-h-[28px] px-1.5 text-[10px]' : 'min-h-[32px] px-2 text-[11px]'
            } rounded-lg font-extrabold tabular-nums transition-colors tap-tactile ${
              active
                ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};
