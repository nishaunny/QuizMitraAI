import React from 'react';
import { ArrowRight, Check, HeartHandshake, Mic, Play, Volume2, WifiOff } from 'lucide-react';
import { GeneratedQuiz, LanguageCode, LanguageConfig } from '../types';
import { LANGUAGES } from '../data/languages';
import { OFFLINE_STARTER_QUIZZES } from '../data/offlineQuizzes';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  selectedLanguage: LanguageConfig;
  onSelectLanguage: (code: LanguageCode, speakGreeting?: boolean) => void;
  onStartVoiceQuiz: () => void;
  onOpenGrandmaMode: () => void;
  cachedQuizzes: GeneratedQuiz[];
  onStartCachedQuiz: (quiz: GeneratedQuiz) => void;
  onSpeakSample: (text: string) => void;
}

const HERO_IMG = '/src/assets/images/hero_bharat_voice_learning_1795849266232.jpg';
const GRANDMA_IMG = '/src/assets/images/grandma_mode_companion_1795849268520.jpg';

export const HomeView: React.FC<HomeViewProps> = ({
  selectedLanguage,
  onSelectLanguage,
  onStartVoiceQuiz,
  onOpenGrandmaMode,
  cachedQuizzes,
  onStartCachedQuiz,
  onSpeakSample,
}) => {
  const starterList = [
    ...cachedQuizzes.slice(0, 3),
    ...Object.values(OFFLINE_STARTER_QUIZZES).filter(
      (starter) => !cachedQuizzes.some((c) => c.id === starter.id)
    ),
  ].slice(0, 4);

  return (
    <div className="space-y-12 pb-8">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
          <p className="text-sm font-medium text-[var(--ink-secondary)]">
            Voice-first learning across 10 Indian languages
            <span className="mx-2" aria-hidden="true">·</span>
            Minimal typing required
          </p>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight leading-[1.12] text-[var(--ink-primary)]">
            Turning every conversation into learning in every Indian language.
          </h1>

          <p className="text-base sm:text-lg leading-relaxed text-[var(--ink-secondary)] max-w-xl">
            Speak any topic in {selectedLanguage.name} ({selectedLanguage.nativeName}) or nine other regional languages. QuizMitra AI creates a spoken quiz, listens to your voice answers, and coaches you aloud.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartVoiceQuiz}
              className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-3 rounded-xl bg-[var(--accent-saffron)] hover:bg-[var(--accent-saffron-hover)] text-white text-base font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            >
              <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Start Voice Quiz</span>
            </button>

            <button
              type="button"
              onClick={onOpenGrandmaMode}
              className="inline-flex items-center justify-center gap-2 min-h-[52px] px-5 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)] text-base font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HeartHandshake className="w-5 h-5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
              <span>Try Grandma Mode</span>
            </button>

            <PWAInstallButton variant="subtle" />
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs sm:text-sm text-[var(--ink-muted)]">
            <span>School & Board Exams</span>
            <span aria-hidden="true">·</span>
            <span>Govt Exam Prep</span>
            <span aria-hidden="true">·</span>
            <span>Health & Financial Literacy</span>
            <span aria-hidden="true">·</span>
            <span>Works Offline</span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[260px] rounded-2xl surface-card overflow-hidden bg-gradient-to-br from-[#FFF7ED] via-[#FAFAF8] to-[#EEF4FF] flex items-center justify-center">
            <img
              src={HERO_IMG}
              alt="Indian learners including a schoolgirl, college student, and grandmother connected by voice learning waveforms"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:h-full"
            />
          </div>
        </div>
      </section>

      {/* Step 1: Language Selection */}
      <section aria-labelledby="language-selection-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div>
            <h2 id="language-selection-heading" className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
              01. Choose Your Voice Language
            </h2>
            <p className="text-sm sm:text-base text-[var(--ink-secondary)] mt-1">
              Tap a language card to hear a welcome greeting and set your quiz language.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSpeakSample(`${selectedLanguage.greeting} ${selectedLanguage.topicPrompt}`)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-sm font-medium text-[var(--ink-primary)] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-[var(--accent-saffron)]" aria-hidden="true" />
            <span>Hear {selectedLanguage.name}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {LANGUAGES.map((lang) => {
            const isSelected = lang.code === selectedLanguage.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code, true)}
                aria-pressed={isSelected}
                className={`group relative text-left p-4 rounded-2xl min-h-[104px] flex flex-col justify-between transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] ${
                  isSelected
                    ? 'bg-[var(--accent-saffron-soft)] border-2 border-[var(--accent-saffron)]'
                    : 'surface-card hover:border-[var(--accent-saffron)]/60 hover:bg-[var(--surface-subtle)]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)] leading-tight">
                    {lang.nativeName}
                  </span>
                  {isSelected && (
                    <span className="w-6 h-6 rounded-full bg-[var(--accent-saffron)] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                  <span className="font-semibold text-[var(--ink-primary)]">{lang.name}</span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">{lang.speechLocale}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Flagship Innovation: Grandma Mode */}
      <section
        aria-labelledby="grandma-spotlight-heading"
        className="rounded-2xl surface-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
      >
        <div className="lg:col-span-5 bg-gradient-to-br from-[#EBF9F6] to-[#FFF7ED] min-h-[240px]">
          <img
            src={GRANDMA_IMG}
            alt="Smiling Indian grandmother learning through voice conversation on her phone on a sunlit veranda"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-5">
          <p className="text-sm font-semibold text-[var(--accent-emerald)]">
            Flagship Bharat Innovation
            <span className="mx-2 text-[var(--ink-muted)]" aria-hidden="true">·</span>
            <span className="text-[var(--ink-secondary)] font-normal">Zero typing · Warm spoken guidance</span>
          </p>

          <h2 id="grandma-spotlight-heading" className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
            Grandma Mode — Gentle Voice Learning for Elders
          </h2>

          <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
            Designed so parents and grandparents can simply say &ldquo;Teach me about diabetes&rdquo; or &ldquo;How to stay safe from phone scams&rdquo; in their mother tongue. QuizMitra explains in three calm stories, checks understanding with a friendly mini-quiz, and gives spoken encouragement.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenGrandmaMode}
              className="inline-flex items-center gap-2 min-h-[52px] px-6 py-3 rounded-xl bg-[var(--accent-emerald)] hover:opacity-95 text-white text-base font-semibold transition-opacity whitespace-nowrap cursor-pointer"
            >
              <span>Open Grandma Mode</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <span className="text-sm text-[var(--ink-muted)]">
              Extra-large text and slow, respectful narration included
            </span>
          </div>
        </div>
      </section>

      {/* Offline-Ready Practice Quizzes */}
      <section aria-labelledby="offline-ready-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h2 id="offline-ready-heading" className="font-display text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
              02. Instant & Offline-Cached Quizzes
            </h2>
            <p className="text-sm text-[var(--ink-secondary)] mt-0.5">
              Ready to play immediately — even with low or zero mobile data.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)]">
            <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
            Saved locally on this device
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {starterList.map((quiz) => (
            <button
              key={quiz.id}
              type="button"
              onClick={() => onStartCachedQuiz(quiz)}
              className="text-left p-5 rounded-2xl surface-card hover:border-[var(--accent-saffron)] transition-colors flex flex-col justify-between gap-4 min-h-[144px] cursor-pointer"
            >
              <div className="space-y-1.5">
                <p className="text-xs text-[var(--ink-muted)]">
                  {quiz.languageName}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {quiz.questions.length} Questions
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {quiz.difficulty}
                </p>
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)] leading-snug">
                  {quiz.quizTitle}
                </h3>
              </div>

              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-saffron)]">
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Play Voice Quiz</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
