import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { playTapSfx } from '../audio/sfx';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

interface VoiceInputButtonProps {
  lang?: 'ar-EG' | 'en-US';
  onTranscript: (text: string) => void;
  onStatusMessage?: (msgAr: string) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  lang = 'ar-EG',
  onTranscript,
  onStatusMessage,
  disabled = false,
  compact = false,
}) => {
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.abort();
      } catch {}
    };
  }, []);

  const handleToggle = () => {
    playTapSfx();
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      onStatusMessage?.('المتصفح هنا مش بيدعم المايك المباشر — اكتبي سؤالك بالكيبورد وهرد عليكي فوراً.');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = false;
      rec.interimResults = false;

      rec.onresult = (ev) => {
        let finalStr = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const t = ev.results[i]?.[0]?.transcript;
          if (t) finalStr += (finalStr ? ' ' : '') + t.trim();
        }
        if (finalStr.trim()) {
          onTranscript(finalStr.trim());
        }
      };

      rec.onerror = () => {
        setListening(false);
        onStatusMessage?.('مسمعتش الصوت كويس — جربي تاني أو اكتبي سؤالك بالكيبورد.');
      };

      rec.onend = () => {
        setListening(false);
      };

      recRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      onStatusMessage?.('مقدرناش نفتح المايك دلوقتي — اكتبي سؤالك وهجاوبك حالاً.');
    }
  };

  return (
    <button
      type="button"
      dir="ltr"
      disabled={disabled}
      onClick={handleToggle}
      aria-label={listening ? 'Stop voice input' : 'Speak question'}
      title={listening ? 'Stop' : `Speak (${lang === 'ar-EG' ? 'Arabic' : 'English'})`}
      className={`min-h-[42px] ${compact ? 'min-w-[42px] px-2' : 'px-2.5'} rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1 shrink-0 tap-tactile transition-colors ${
        listening
          ? 'bg-[var(--brand-rose)] text-white border-transparent animate-pulse'
          : 'bg-[var(--bg-subtle)] text-[var(--ink-primary)] border-[var(--border-hairline)]'
      }`}
    >
      {listening ? <MicOff className="w-4 h-4 shrink-0" /> : <Mic className="w-4 h-4 shrink-0 text-[var(--brand-primary)]" />}
      {!compact && <span>{listening ? 'Stop' : 'Speak'}</span>}
    </button>
  );
};
