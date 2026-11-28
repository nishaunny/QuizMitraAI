import React, { useEffect, useState } from 'react';
import { ArrowRight, Keyboard, Loader2, RotateCcw, Volume2 } from 'lucide-react';
import {
  DifficultyLevel,
  LanguageConfig,
  QuestionCount,
  QuestionMode,
} from '../types';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { VoiceMicButton } from './VoiceMicButton';

interface TopicSetupViewProps {
  language: LanguageConfig;
  isOnline: boolean;
  isGenerating: boolean;
  errorMessage: string | null;
  onSpeak: (text: string) => void;
  onStopSpeak: () => void;
  onGenerateQuiz: (config: {
    topic: string;
    count: QuestionCount;
    difficulty: DifficultyLevel;
    questionMode: QuestionMode;
  }) => void;
}

const QUESTION_COUNTS: QuestionCount[] = [5, 10, 20];
const DIFFICULTIES: DifficultyLevel[] = ['Easy', 'Medium', 'Hard'];
const QUESTION_MODES: QuestionMode[] = ['Multiple Choice', 'Spoken Answer', 'Mixed Mode'];

export const TopicSetupView: React.FC<TopicSetupViewProps> = ({
  language,
  isOnline,
  isGenerating,
  errorMessage,
  onSpeak,
  onStopSpeak,
  onGenerateQuiz,
}) => {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState<QuestionCount>(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Medium');
  const [questionMode, setQuestionMode] = useState<QuestionMode>('Mixed Mode');
  const [showTyping, setShowTyping] = useState(false);

  const voice = useVoiceInput({
    language,
    isOnline,
    onFinalTranscript: (text) => {
      setTopic(text);
    },
  });

  useEffect(() => {
    voice.resetTranscript();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language.code]);

  const handleToggleMic = () => {
    onStopSpeak();
    voice.startListening(false);
  };

  const handleHdCapture = () => {
    onStopSpeak();
    voice.startListening(true);
  };

  const handleRetryVoice = () => {
    setTopic('');
    voice.resetTranscript();
    onStopSpeak();
    voice.startListening(false);
  };

  const handleSubmit = (chosenTopic?: string) => {
    const finalTopic = (chosenTopic ?? topic).trim();
    if (!finalTopic || isGenerating) return;
    onStopSpeak();
    onGenerateQuiz({
      topic: finalTopic,
      count,
      difficulty,
      questionMode,
    });
  };

  const recognizedDisplay = voice.interimTranscript || topic;

  return (
    <div className="space-y-8 pb-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <p className="text-xs sm:text-sm font-medium text-[var(--ink-secondary)]">
            {language.nativeName} ({language.name})
            <span className="mx-2" aria-hidden="true">·</span>
            Step 2 &amp; 3: Voice Topic &amp; Quiz Setup
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] mt-1">
            {language.topicPrompt}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onSpeak(language.topicPrompt)}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-sm font-medium text-[var(--ink-primary)] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-[var(--accent-saffron)]" aria-hidden="true" />
          <span>Speak Prompt</span>
        </button>
      </div>

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Giant Voice Stage */}
        <div className="lg:col-span-7 rounded-2xl surface-card p-6 sm:p-8 space-y-6">
          <div className="py-4 flex flex-col items-center">
            <VoiceMicButton
              isListening={voice.isListening}
              isTranscribing={voice.isTranscribing}
              onToggle={handleToggleMic}
              onHdCapture={handleHdCapture}
              showHdFallback={isOnline}
              label={language.tapToSpeakLabel}
              listeningLabel={language.listeningLabel}
              accent="saffron"
              size="xl"
            />
          </div>

          {/* Recognized Speech Output */}
          <div className="rounded-xl bg-[var(--surface-subtle)] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
              <span className="font-semibold text-[var(--ink-primary)]">Recognized Topic</span>
              {voice.confidence !== null && (
                <span className="font-mono tabular-nums">
                  {Math.round(voice.confidence * 100)}% voice confidence
                </span>
              )}
            </div>

            {recognizedDisplay ? (
              <p className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)] break-words" aria-live="polite">
                &ldquo;{recognizedDisplay}&rdquo;
              </p>
            ) : (
              <p className="text-sm text-[var(--ink-muted)]">
                Say a subject like &ldquo;{language.quickTopics[0].label}&rdquo; or &ldquo;{language.quickTopics[1].label}&rdquo;.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {topic && (
                <button
                  type="button"
                  onClick={handleRetryVoice}
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry Voice</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowTyping((prev) => !prev)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showTyping ? 'Hide keyboard' : 'Type or edit topic'}</span>
              </button>
            </div>

            {showTyping && (
              <div className="pt-2">
                <label htmlFor="topic-text-input" className="sr-only">
                  Enter quiz topic
                </label>
                <input
                  id="topic-text-input"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSubmit();
                  }}
                  placeholder={`Type a topic in ${language.name} or English...`}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] text-base text-[var(--ink-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-saffron)]"
                />
              </div>
            )}
          </div>

          {(voice.error || errorMessage) && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {voice.error || errorMessage}
            </div>
          )}

          {/* Quick Topic Starters */}
          <div className="space-y-3 pt-2">
            <p className="text-xs font-semibold text-[var(--ink-secondary)]">
              Or tap a popular Bharat topic
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {language.quickTopics.map((item) => {
                const isActive = topic.toLowerCase() === item.label.toLowerCase() || topic.toLowerCase() === item.englishTopic.toLowerCase();
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTopic(item.label)}
                    className={`text-left p-3.5 rounded-xl min-h-[68px] flex flex-col justify-between transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--accent-saffron-soft)] border-2 border-[var(--accent-saffron)]'
                        : 'border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <span className="text-xs text-[var(--ink-muted)]">{item.category}</span>
                    <span className="text-sm font-semibold text-[var(--ink-primary)] leading-snug mt-1">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Quiz Preferences & Launch */}
        <div className="lg:col-span-5 rounded-2xl surface-card p-6 sm:p-7 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
              Quiz Preferences
            </h2>
            <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
              Questions will be generated and spoken in {language.name} ({language.nativeName}).
            </p>
          </div>

          {/* Question Count */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[var(--ink-primary)]">
              Number of Questions
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--surface-subtle)]">
              {QUESTION_COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCount(n)}
                  aria-pressed={count === n}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold tabular-nums transition-colors cursor-pointer ${
                    count === n
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {n} Qs
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[var(--ink-primary)]">
              Difficulty Level
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--surface-subtle)]">
              {DIFFICULTIES.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficulty(level)}
                  aria-pressed={difficulty === level}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    difficulty === level
                      ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Question Mode */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[var(--ink-primary)]">
              Answer Mode
            </span>
            <div className="grid grid-cols-1 gap-2">
              {QUESTION_MODES.map((mode) => {
                const desc =
                  mode === 'Multiple Choice'
                    ? '4 spoken options — answer by voice or tap'
                    : mode === 'Spoken Answer'
                    ? 'Open voice answers with smart fuzzy AI matching'
                    : 'Balanced mix of Multiple Choice & Spoken Answer';
                const active = questionMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setQuestionMode(mode)}
                    aria-pressed={active}
                    className={`text-left p-3.5 rounded-xl min-h-[56px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-indigo-soft)] border-2 border-[var(--accent-indigo)]'
                        : 'border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[var(--ink-primary)]">{mode}</div>
                    <div className="text-xs text-[var(--ink-secondary)] mt-0.5">{desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={!topic.trim() || isGenerating}
            onClick={() => handleSubmit()}
            className="w-full min-h-[56px] px-6 py-3.5 rounded-xl bg-[var(--accent-saffron)] hover:bg-[var(--accent-saffron-hover)] disabled:opacity-50 text-white text-base font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow-sm"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                <span>Creating {language.name} Quiz...</span>
              </>
            ) : (
              <>
                <span>Generate Voice Quiz</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </>
            )}
          </button>

          {!isOnline && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
              You are offline. Tapping Generate will launch a cached {language.name} offline quiz so you can keep learning.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
