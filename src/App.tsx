import React, { useCallback, useEffect, useState } from 'react';
import {
  Accessibility,
  HeartHandshake,
  History,
  Home,
  Mic,
} from 'lucide-react';
import {
  AccessibilitySettings,
  AppTab,
  DifficultyLevel,
  GeneratedQuiz,
  LanguageCode,
  QuestionCount,
  QuestionMode,
  QuizAttemptHistory,
  QuizResponseRecord,
} from './types';
import { getLanguageByCode } from './data/languages';
import { getOfflineFallbackQuiz } from './data/offlineQuizzes';
import {
  clearHistoryStorage,
  computeTier,
  loadAccessibilitySettings,
  loadCachedQuizzes,
  loadHistory,
  loadLanguage,
  saveAccessibilitySettings,
  saveAttemptToHistory,
  saveLanguage,
  saveQuizToOfflineCache,
} from './utils/storage';
import { generateQuizApi } from './utils/api';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useVoiceOutput } from './hooks/useVoiceOutput';
import { HomeView } from './components/HomeView';
import { TopicSetupView } from './components/TopicSetupView';
import { QuizRunnerView } from './components/QuizRunnerView';
import { ScoreCardView } from './components/ScoreCardView';
import { GrandmaModeView } from './components/GrandmaModeView';
import { HistoryView } from './components/HistoryView';
import { AccessibilityDrawer } from './components/AccessibilityDrawer';
import { OfflineIndicator } from './components/PWAInstallButton';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [languageCode, setLanguageCode] = useState<LanguageCode>(() => loadLanguage());
  const [settings, setSettings] = useState<AccessibilitySettings>(() =>
    loadAccessibilitySettings()
  );
  const [isA11yOpen, setIsA11yOpen] = useState(false);

  // Quiz lifecycle state
  const [activeQuiz, setActiveQuiz] = useState<GeneratedQuiz | null>(null);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttemptHistory | null>(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  // Local persistence state
  const [history, setHistory] = useState<QuizAttemptHistory[]>(() => loadHistory());
  const [cachedQuizzes, setCachedQuizzes] = useState<GeneratedQuiz[]>(() =>
    loadCachedQuizzes()
  );

  const isOnline = useOnlineStatus();
  const selectedLanguage = getLanguageByCode(languageCode);
  const voiceOut = useVoiceOutput(selectedLanguage, settings, isOnline);

  // Apply root accessibility classes cleanly
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('large-font', settings.largeFont);
    html.classList.toggle('high-contrast', settings.highContrast);
    saveAccessibilitySettings(settings);
  }, [settings]);

  const handleSelectLanguage = useCallback(
    (code: LanguageCode, speakGreeting = false) => {
      voiceOut.stop();
      setLanguageCode(code);
      saveLanguage(code);
      if (speakGreeting) {
        const lang = getLanguageByCode(code);
        void voiceOut.speak(lang.greeting, { languageOverride: lang });
      }
    },
    [voiceOut]
  );

  const handleNavigate = (tab: AppTab) => {
    voiceOut.stop();
    if (tab !== 'quiz') {
      setActiveQuiz(null);
      setLatestAttempt(null);
    }
    setQuizError(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateQuiz = async (config: {
    topic: string;
    count: QuestionCount;
    difficulty: DifficultyLevel;
    questionMode: QuestionMode;
  }) => {
    setIsGeneratingQuiz(true);
    setQuizError(null);
    setLatestAttempt(null);

    try {
      let generated: GeneratedQuiz;
      if (!isOnline) {
        generated = getOfflineFallbackQuiz(languageCode);
      } else {
        generated = await generateQuizApi({
          topic: config.topic,
          language: selectedLanguage,
          count: config.count,
          difficulty: config.difficulty,
          questionMode: config.questionMode,
        });
      }

      if (!generated.questions || generated.questions.length === 0) {
        throw new Error('No questions were returned. Please try speaking a clearer topic.');
      }

      const updatedCache = saveQuizToOfflineCache(generated);
      setCachedQuizzes(updatedCache);
      setActiveQuiz(generated);
      setActiveTab('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setQuizError(
        err instanceof Error ? err.message : 'Unable to generate quiz right now. Please try again.'
      );
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleStartCachedQuiz = (quiz: GeneratedQuiz) => {
    voiceOut.stop();
    setLanguageCode(quiz.languageCode);
    saveLanguage(quiz.languageCode);
    setLatestAttempt(null);
    setActiveQuiz(quiz);
    setActiveTab('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuizComplete = (responses: QuizResponseRecord[], timeTakenSec: number) => {
    if (!activeQuiz) return;

    const totalQuestions = activeQuiz.questions.length;
    const score = responses.reduce((sum, r) => sum + r.evaluation.score, 0);
    const correctCount = responses.filter((r) => r.evaluation.status === 'correct').length;
    const partialCount = responses.filter(
      (r) => r.evaluation.status === 'partially_correct'
    ).length;
    const wrongCount = totalQuestions - correctCount - partialCount;
    const percentage = Math.round((score / Math.max(totalQuestions, 1)) * 100);
    const tier = computeTier(percentage);

    const attempt: QuizAttemptHistory = {
      id: `attempt-${Date.now()}`,
      quizTitle: activeQuiz.quizTitle,
      topic: activeQuiz.topic,
      languageCode: activeQuiz.languageCode,
      languageName: activeQuiz.languageName,
      difficulty: activeQuiz.difficulty,
      totalQuestions,
      correctCount,
      partialCount,
      wrongCount,
      score: Math.round(score * 10) / 10,
      percentage,
      timeTakenSec,
      tier,
      completedAt: Date.now(),
      responses,
    };

    const updatedHistory = saveAttemptToHistory(attempt);
    setHistory(updatedHistory);
    setLatestAttempt(attempt);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearHistory = () => {
    clearHistoryStorage();
    setHistory([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* Skip to Main Content for Screen Readers */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--accent-indigo)] focus:text-white"
      >
        Skip to main content
      </a>

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-[56px] md:h-[68px] bg-[var(--surface-card)]/95 backdrop-blur-md border-b border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display text-xl font-bold tracking-tight text-[var(--ink-primary)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-lg"
          >
            QuizMitra AI
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--ink-secondary)]"
          >
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'quiz', label: 'Voice Quiz' },
                { id: 'grandma', label: 'Grandma Mode' },
                { id: 'history', label: 'History' },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-[var(--ink-primary)] font-semibold border-[var(--accent-saffron)]'
                      : 'border-transparent hover:text-[var(--ink-primary)] hover:border-[var(--border-hairline)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Accessibility & Voice Settings) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsA11yOpen(true)}
              aria-label="Open Accessibility and Voice Settings"
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--border-hairline)]/60 text-xs sm:text-sm font-semibold text-[var(--ink-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Accessibility className="w-4 h-4 text-[var(--accent-saffron)] shrink-0" aria-hidden="true" />
              <span>Accessibility</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main
        id="main-content"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-24 md:pb-12"
      >
        {activeTab === 'home' && (
          <HomeView
            selectedLanguage={selectedLanguage}
            onSelectLanguage={handleSelectLanguage}
            onStartVoiceQuiz={() => handleNavigate('quiz')}
            onOpenGrandmaMode={() => handleNavigate('grandma')}
            cachedQuizzes={cachedQuizzes}
            onStartCachedQuiz={handleStartCachedQuiz}
            onSpeakSample={(text) => void voiceOut.speak(text)}
          />
        )}

        {activeTab === 'quiz' && !activeQuiz && (
          <TopicSetupView
            language={selectedLanguage}
            isOnline={isOnline}
            isGenerating={isGeneratingQuiz}
            errorMessage={quizError}
            onSpeak={(text) => void voiceOut.speak(text)}
            onStopSpeak={voiceOut.stop}
            onGenerateQuiz={handleGenerateQuiz}
          />
        )}

        {activeTab === 'quiz' && activeQuiz && !latestAttempt && (
          <QuizRunnerView
            quiz={activeQuiz}
            language={selectedLanguage}
            settings={settings}
            isOnline={isOnline}
            isSpeaking={voiceOut.isSpeaking}
            isLoadingSpeech={voiceOut.isLoadingSpeech}
            onSpeak={(text, opts) => void voiceOut.speak(text, opts)}
            onStopSpeak={voiceOut.stop}
            onComplete={handleQuizComplete}
            onExit={() => {
              setActiveQuiz(null);
              setLatestAttempt(null);
            }}
          />
        )}

        {activeTab === 'quiz' && activeQuiz && latestAttempt && (
          <ScoreCardView
            attempt={latestAttempt}
            language={selectedLanguage}
            autoSpeak={settings.autoSpeak}
            onSpeak={(text) => void voiceOut.speak(text)}
            onNewQuiz={() => {
              voiceOut.stop();
              setActiveQuiz(null);
              setLatestAttempt(null);
            }}
            onRetryQuiz={() => {
              voiceOut.stop();
              setLatestAttempt(null);
            }}
            onOpenGrandmaMode={() => handleNavigate('grandma')}
          />
        )}

        {activeTab === 'grandma' && (
          <GrandmaModeView
            language={selectedLanguage}
            isOnline={isOnline}
            isSpeaking={voiceOut.isSpeaking}
            onSpeak={(text, opts) => void voiceOut.speak(text, opts)}
            onStopSpeak={voiceOut.stop}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            history={history}
            cachedQuizzes={cachedQuizzes}
            onStartNewQuiz={() => handleNavigate('quiz')}
            onPlayCachedQuiz={handleStartCachedQuiz}
            onClearHistory={handleClearHistory}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[var(--border-hairline)] bg-[var(--surface-card)]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-[var(--ink-muted)]">
          <span>QuizMitra AI — Turning every conversation into learning in every Indian language.</span>
          <span>10 Indian Languages · Offline Ready · Voice-First Accessibility</span>
        </div>
      </footer>

      {/* Mobile Bottom Thumb-Zone Navigation (Height 60px, Total Sticky <= 15%) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface-card)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] pb-safe"
      >
        <div className="grid grid-cols-4 h-[60px] items-center">
          {(
            [
              { id: 'home', label: 'Home', Icon: Home },
              { id: 'quiz', label: 'Voice Quiz', Icon: Mic },
              { id: 'grandma', label: 'Grandma', Icon: HeartHandshake },
              { id: 'history', label: 'History', Icon: History },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? id === 'grandma'
                      ? 'text-[var(--accent-emerald)] font-semibold'
                      : 'text-[var(--accent-saffron)] font-semibold'
                    : 'text-[var(--ink-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] leading-tight whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Accessibility & Voice Settings Drawer */}
      <AccessibilityDrawer
        isOpen={isA11yOpen}
        onClose={() => setIsA11yOpen(false)}
        settings={settings}
        onChange={setSettings}
        languageCode={languageCode}
        onSelectLanguage={(code) => handleSelectLanguage(code, false)}
      />

      {/* Non-Intrusive Offline Status Indicator */}
      <OfflineIndicator />
    </div>
  );
}
