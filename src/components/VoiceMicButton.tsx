import React from 'react';
import { Loader2, Mic, Square } from 'lucide-react';

interface VoiceMicButtonProps {
  isListening: boolean;
  isTranscribing: boolean;
  onToggle: () => void;
  onHdCapture?: () => void;
  showHdFallback?: boolean;
  label: string;
  listeningLabel: string;
  accent?: 'saffron' | 'emerald';
  size?: 'lg' | 'xl';
}

export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  isListening,
  isTranscribing,
  onToggle,
  onHdCapture,
  showHdFallback = false,
  label,
  listeningLabel,
  accent = 'saffron',
  size = 'xl',
}) => {
  const isEmerald = accent === 'emerald';
  const dim = size === 'xl' ? 'w-28 h-28 sm:w-32 sm:h-32' : 'w-24 h-24 sm:w-28 sm:h-28';

  const bgClass = isListening
    ? 'bg-red-600 hover:bg-red-700 text-white'
    : isEmerald
    ? 'bg-[var(--accent-emerald)] hover:opacity-95 text-white'
    : 'bg-[var(--accent-saffron)] hover:bg-[var(--accent-saffron-hover)] text-white';

  const ringColor = isListening
    ? 'border-red-500/60'
    : isEmerald
    ? 'border-teal-600/40'
    : 'border-[#D95D1E]/40';

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center">
        {isListening && (
          <>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full border-2 ${ringColor} voice-ripple`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 rounded-full border-2 ${ringColor} voice-ripple-delayed`}
            />
          </>
        )}

        <button
          type="button"
          onClick={onToggle}
          disabled={isTranscribing}
          aria-label={isListening ? 'Stop listening' : label}
          aria-pressed={isListening}
          className={`relative z-10 flex items-center justify-center rounded-full shadow-lg transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1D4ED8]/40 cursor-pointer disabled:opacity-70 ${dim} ${bgClass}`}
        >
          {isTranscribing ? (
            <Loader2 className="w-10 h-10 animate-spin" aria-hidden="true" />
          ) : isListening ? (
            <Square className="w-9 h-9 fill-current" aria-hidden="true" />
          ) : (
            <Mic className="w-11 h-11" strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="text-center space-y-1.5">
        <p className="text-base font-semibold text-[var(--ink-primary)]" aria-live="polite">
          {isTranscribing
            ? 'Understanding your voice...'
            : isListening
            ? listeningLabel
            : label}
        </p>

        {showHdFallback && onHdCapture && !isListening && !isTranscribing && (
          <button
            type="button"
            onClick={onHdCapture}
            className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] underline underline-offset-4 hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            Having trouble with accent? Try AI Voice Capture
          </button>
        )}
      </div>
    </div>
  );
};
