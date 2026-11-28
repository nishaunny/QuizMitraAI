import React from 'react';
import { Eye, Gauge, Type, Volume2, X } from 'lucide-react';
import { AccessibilitySettings, LanguageCode } from '../types';
import { LANGUAGES } from '../data/languages';
import { PWAInstallButton } from './PWAInstallButton';

interface AccessibilityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AccessibilitySettings;
  onChange: (next: AccessibilitySettings) => void;
  languageCode: LanguageCode;
  onSelectLanguage: (code: LanguageCode) => void;
}

export const AccessibilityDrawer: React.FC<AccessibilityDrawerProps> = ({
  isOpen,
  onClose,
  settings,
  onChange,
  languageCode,
  onSelectLanguage,
}) => {
  if (!isOpen) return null;

  const toggle = (key: keyof Pick<AccessibilitySettings, 'largeFont' | 'highContrast' | 'slowSpeech' | 'autoSpeak'>) => {
    onChange({ ...settings, [key]: !settings[key] });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full overflow-y-auto bg-[var(--surface-card)] border-l border-[var(--border-hairline)] p-6 flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border-hairline)]">
            <div>
              <h2 id="a11y-drawer-title" className="font-display text-xl font-bold text-[var(--ink-primary)]">
                Accessibility & Voice
              </h2>
              <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
                Comfortable reading and listening for every learner
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close accessibility panel"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Toggle Rows */}
          <div className="space-y-3">
            <button
              type="button"
              role="switch"
              aria-checked={settings.largeFont}
              onClick={() => toggle('largeFont')}
              className="w-full min-h-[56px] p-4 rounded-xl border border-[var(--border-hairline)] flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Type className="w-5 h-5 text-[var(--accent-saffron)] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">Large Font Mode</div>
                  <div className="text-xs text-[var(--ink-secondary)]">Bigger text for elders and small screens</div>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                  settings.largeFont
                    ? 'bg-[var(--accent-emerald)] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {settings.largeFont ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={settings.highContrast}
              onClick={() => toggle('highContrast')}
              className="w-full min-h-[56px] p-4 rounded-xl border border-[var(--border-hairline)] flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Eye className="w-5 h-5 text-[var(--accent-indigo)] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">High Contrast Mode</div>
                  <div className="text-xs text-[var(--ink-secondary)]">Sharp daylight contrast and clear borders</div>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                  settings.highContrast
                    ? 'bg-[var(--accent-emerald)] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {settings.highContrast ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={settings.slowSpeech}
              onClick={() => toggle('slowSpeech')}
              className="w-full min-h-[56px] p-4 rounded-xl border border-[var(--border-hairline)] flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Gauge className="w-5 h-5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">Gentle Slow Speech</div>
                  <div className="text-xs text-[var(--ink-secondary)]">Reads questions and feedback unhurriedly</div>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                  settings.slowSpeech
                    ? 'bg-[var(--accent-emerald)] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {settings.slowSpeech ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={settings.autoSpeak}
              onClick={() => toggle('autoSpeak')}
              className="w-full min-h-[56px] p-4 rounded-xl border border-[var(--border-hairline)] flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Volume2 className="w-5 h-5 text-[var(--accent-saffron)] shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-semibold text-[var(--ink-primary)]">Auto-Speak Questions</div>
                  <div className="text-xs text-[var(--ink-secondary)]">Automatically reads each question aloud</div>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                  settings.autoSpeak
                    ? 'bg-[var(--accent-emerald)] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                {settings.autoSpeak ? 'On' : 'Off'}
              </span>
            </button>
          </div>

          {/* Voice Engine Segmented Control */}
          <div className="pt-2 border-t border-[var(--border-hairline)]">
            <label className="block text-sm font-semibold text-[var(--ink-primary)] mb-2">
              Spoken Voice Engine
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--surface-subtle)]">
              <button
                type="button"
                onClick={() => onChange({ ...settings, voiceEngine: 'ai' })}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  settings.voiceEngine === 'ai'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Natural AI Voice
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...settings, voiceEngine: 'device' })}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  settings.voiceEngine === 'device'
                    ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                Fast Offline Voice
              </button>
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-2">
              AI Voice delivers warm multilingual pronunciation across all 10 languages and falls back to offline device voice automatically.
            </p>
          </div>

          {/* Quick Language Picker */}
          <div className="pt-2 border-t border-[var(--border-hairline)]">
            <label htmlFor="a11y-lang-select" className="block text-sm font-semibold text-[var(--ink-primary)] mb-2">
              Quiz & Voice Language
            </label>
            <select
              id="a11y-lang-select"
              value={languageCode}
              onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
              className="w-full min-h-[48px] px-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] text-sm font-medium text-[var(--ink-primary)]"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} — {lang.name}
                </option>
              ))}
            </select>
          </div>

          {/* Offline PWA Install */}
          <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-col gap-2">
            <div className="text-sm font-semibold text-[var(--ink-primary)]">Offline App Access</div>
            <p className="text-xs text-[var(--ink-secondary)]">
              Install QuizMitra AI on your phone for instant launch and cached offline quizzes.
            </p>
            <div className="mt-1">
              <PWAInstallButton variant="primary" />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[48px] rounded-xl bg-[var(--accent-saffron)] text-white text-sm font-semibold hover:bg-[var(--accent-saffron-hover)] transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};
