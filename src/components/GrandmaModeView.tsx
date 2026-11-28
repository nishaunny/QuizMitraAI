import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  Lightbulb,
  Loader2,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GrandmaLesson, LanguageConfig } from '../types';
import { OFFLINE_GRANDMA_LESSONS } from '../data/offlineQuizzes';
import { generateGrandmaLessonApi } from '../utils/api';
import { useVoiceInput } from '../hooks/useVoiceInput';
import { VoiceMicButton } from './VoiceMicButton';

interface GrandmaModeViewProps {
  language: LanguageConfig;
  isOnline: boolean;
  isSpeaking: boolean;
  onSpeak: (text: string, opts?: { style?: string; slowOverride?: boolean }) => void;
  onStopSpeak: () => void;
}

const GRANDMA_IMG = '/src/assets/images/grandma_mode_companion_1795849268520.jpg';
const GRANDMA_STYLE =
  'Very warm, gentle, patient, respectful Indian family voice speaking slowly and affectionately to an elderly grandparent';

type GrandmaStage = 'welcome' | 'story' | 'quiz' | 'complete';

export const GrandmaModeView: React.FC<GrandmaModeViewProps> = ({
  language,
  isOnline,
  isSpeaking,
  onSpeak,
  onStopSpeak,
}) => {
  const [stage, setStage] = useState<GrandmaStage>('welcome');
  const [lesson, setLesson] = useState<GrandmaLesson | null>(null);
  const [storyIndex, setStoryIndex] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<{
    correct: boolean;
    spokenAnswer: string;
    message: string;
  } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const startLesson = async (spokenTopic: string) => {
    const clean = spokenTopic.trim();
    if (!clean) return;
    onStopSpeak();
    setIsLoading(true);
    setError(null);

    try {
      let generated: GrandmaLesson;
      if (isOnline) {
        generated = await generateGrandmaLessonApi({ topic: clean, language });
      } else {
        generated = OFFLINE_GRANDMA_LESSONS.en_diabetes;
      }
      setLesson(generated);
      setStoryIndex(0);
      setQuizIndex(0);
      setCorrectCount(0);
      setQuizFeedback(null);
      setShowHint(false);
      setStage('story');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not prepare your lesson right now. Please tap again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const evaluateGrandmaAnswer = (answerText: string) => {
    if (!lesson || quizFeedback) return;
    const q = lesson.miniQuiz[quizIndex];
    if (!q) return;

    const norm = answerText.toLowerCase().trim();
    const validCandidates = [q.expectedAnswer, ...(q.acceptableAliases || [])].map((s) =>
      s.toLowerCase().trim()
    );
    const matched = validCandidates.some(
      (c) => c && (norm === c || norm.includes(c) || (c.length > 3 && c.includes(norm)))
    );

    if (matched) {
      setCorrectCount((c) => c + 1);
      setQuizFeedback({
        correct: true,
        spokenAnswer: answerText,
        message: q.warmExplanation,
      });
      onSpeak(q.warmExplanation, { style: GRANDMA_STYLE, slowOverride: true });
    } else {
      const gentleCorrection = `${q.expectedAnswer}. ${q.warmExplanation}`;
      setQuizFeedback({
        correct: false,
        spokenAnswer: answerText,
        message: gentleCorrection,
      });
      onSpeak(gentleCorrection, { style: GRANDMA_STYLE, slowOverride: true });
    }
  };

  const topicVoice = useVoiceInput({
    language,
    isOnline,
    onFinalTranscript: (text) => {
      void startLesson(text);
    },
  });

  const answerVoice = useVoiceInput({
    language,
    isOnline,
    onFinalTranscript: (text) => {
      evaluateGrandmaAnswer(text);
    },
  });

  // Automatically narrate each story card gently
  useEffect(() => {
    if (stage === 'story' && lesson) {
      const seg = lesson.storySegments[storyIndex];
      if (seg) {
        const prefix = storyIndex === 0 ? `${lesson.greeting} ` : '';
        onSpeak(`${prefix}${seg.heading}. ${seg.spokenText}`, {
          style: GRANDMA_STYLE,
          slowOverride: true,
        });
      }
    }
    return () => onStopSpeak();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, storyIndex, lesson?.id]);

  // Automatically narrate each gentle quiz question
  useEffect(() => {
    if (stage === 'quiz' && lesson) {
      const q = lesson.miniQuiz[quizIndex];
      if (q) {
        setQuizFeedback(null);
        setShowHint(false);
        const optText = q.options.length > 0 ? ` ${q.options.join(', or ')}.` : '';
        onSpeak(`${q.questionText}${optText}`, {
          style: GRANDMA_STYLE,
          slowOverride: true,
        });
      }
    }
    return () => onStopSpeak();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, quizIndex, lesson?.id]);

  // Narrate closing blessing on completion
  useEffect(() => {
    if (stage === 'complete' && lesson) {
      onSpeak(`${lesson.closingBlessing} ${lesson.dailyActionTip}`, {
        style: GRANDMA_STYLE,
        slowOverride: true,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const handleReset = () => {
    onStopSpeak();
    setStage('welcome');
    setLesson(null);
    setError(null);
  };

  return (
    <div className="space-y-8 pb-10 max-w-4xl mx-auto">
      {/* Stage 1: Welcome & Speak Any Everyday Question */}
      {stage === 'welcome' && (
        <>
          <div className="rounded-2xl surface-card overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-5 bg-[#EBF9F6] min-h-[220px]">
              <img
                src={GRANDMA_IMG}
                alt="Grandmother enjoying a gentle voice learning conversation on her phone"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-emerald)]">
                <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                <span>Grandma Mode</span>
                <span className="text-[var(--ink-muted)] font-normal" aria-hidden="true">·</span>
                <span className="text-[var(--ink-secondary)] font-normal">
                  {language.nativeName} · No typing needed
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-[var(--ink-primary)]">
                {language.grandmaGreeting}
              </h1>

              <p className="text-lg text-[var(--ink-secondary)] leading-relaxed">
                {language.grandmaPrompt}
              </p>

              <button
                type="button"
                onClick={() =>
                  onSpeak(`${language.grandmaGreeting} ${language.grandmaPrompt}`, {
                    style: GRANDMA_STYLE,
                    slowOverride: true,
                  })
                }
                className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] text-sm font-semibold self-start hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Volume2 className="w-5 h-5" aria-hidden="true" />
                <span>Hear Welcome Again</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl surface-card p-6 sm:p-8 space-y-8">
            <div className="flex flex-col items-center py-2">
              {isLoading ? (
                <div className="py-10 flex flex-col items-center gap-3 text-center">
                  <Loader2 className="w-12 h-12 animate-spin text-[var(--accent-emerald)]" />
                  <p className="font-display text-xl font-bold text-[var(--ink-primary)]">
                    Preparing a gentle story in {language.name}...
                  </p>
                </div>
              ) : (
                <VoiceMicButton
                  isListening={topicVoice.isListening}
                  isTranscribing={topicVoice.isTranscribing}
                  onToggle={() => {
                    onStopSpeak();
                    topicVoice.startListening(false);
                  }}
                  onHdCapture={() => {
                    onStopSpeak();
                    topicVoice.startListening(true);
                  }}
                  showHdFallback={isOnline}
                  label="Tap the green button and speak"
                  listeningLabel={language.listeningLabel}
                  accent="emerald"
                  size="xl"
                />
              )}
            </div>

            {(topicVoice.error || error) && (
              <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4 text-base text-red-900">
                {topicVoice.error || error}
              </div>
            )}

            <div className="space-y-3 border-t border-[var(--border-hairline)] pt-6">
              <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
                Or tap one of these helpful topics
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {language.grandmaTopics.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void startLesson(item.label)}
                    className="text-left p-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-soft)]/50 min-h-[76px] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <span className="text-lg font-semibold text-[var(--ink-primary)] leading-snug">
                      {item.label}
                    </span>
                    <ArrowRight className="w-5 h-5 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Stage 2: Gentle 3-Step Story Narration */}
      {stage === 'story' && lesson && lesson.storySegments[storyIndex] && (
        <div className="rounded-2xl surface-card p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <p className="text-sm font-semibold text-[var(--accent-emerald)]">
                Story {storyIndex + 1} of {lesson.storySegments.length} · {lesson.lessonTitle}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] mt-1">
                {lesson.storySegments[storyIndex].heading}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[48px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-sm font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer shrink-0"
            >
              Change Topic
            </button>
          </div>

          <p className="text-xl sm:text-2xl leading-relaxed text-[var(--ink-primary)]" aria-live="polite">
            {lesson.storySegments[storyIndex].spokenText}
          </p>

          <div className="rounded-xl bg-[var(--accent-emerald-soft)] p-5 text-base sm:text-lg text-[var(--ink-primary)]">
            <span className="font-bold text-[var(--accent-emerald)]">Key point: </span>
            {lesson.storySegments[storyIndex].keyTakeaway}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                isSpeaking
                  ? onStopSpeak()
                  : onSpeak(
                      `${lesson.storySegments[storyIndex].heading}. ${lesson.storySegments[storyIndex].spokenText}`,
                      { style: GRANDMA_STYLE, slowOverride: true }
                    )
              }
              className="inline-flex items-center gap-2 min-h-[56px] px-5 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-base font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-5 h-5 text-red-600" aria-hidden="true" />
                  <span>Pause Voice</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-5 h-5 text-[var(--accent-emerald)]" aria-hidden="true" />
                  <span>Listen Again</span>
                </>
              )}
            </button>

            {storyIndex > 0 && (
              <button
                type="button"
                onClick={() => setStoryIndex((i) => i - 1)}
                className="inline-flex items-center gap-2 min-h-[56px] px-5 py-3 rounded-xl border border-[var(--border-hairline)] text-base font-semibold text-[var(--ink-primary)] cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
                <span>Previous</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onStopSpeak();
                if (storyIndex + 1 < lesson.storySegments.length) {
                  setStoryIndex((i) => i + 1);
                } else {
                  setStage('quiz');
                }
              }}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[56px] px-7 py-3 rounded-xl bg-[var(--accent-emerald)] hover:opacity-95 text-white text-lg font-semibold cursor-pointer"
            >
              <span>
                {storyIndex + 1 < lesson.storySegments.length
                  ? 'Next Story'
                  : 'Start Friendly Mini-Quiz'}
              </span>
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Stage 3: Friendly 3-Question Voice Check-in */}
      {stage === 'quiz' && lesson && lesson.miniQuiz[quizIndex] && (
        <div className="rounded-2xl surface-card p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <p className="text-base font-semibold text-[var(--accent-emerald)] tabular-nums">
              Friendly Check-in {quizIndex + 1} of {lesson.miniQuiz.length}
            </p>
            <button
              type="button"
              onClick={() =>
                onSpeak(lesson.miniQuiz[quizIndex].questionText, {
                  style: GRANDMA_STYLE,
                  slowOverride: true,
                })
              }
              className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2 rounded-xl bg-[var(--surface-subtle)] text-sm font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[var(--accent-emerald)]" aria-hidden="true" />
              <span>Hear Question</span>
            </button>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-[var(--ink-primary)]">
            {lesson.miniQuiz[quizIndex].questionText}
          </h2>

          {!quizFeedback && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {lesson.miniQuiz[quizIndex].options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => evaluateGrandmaAnswer(opt)}
                    className="min-h-[68px] p-5 rounded-2xl border-2 border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-soft)]/50 text-left text-lg sm:text-xl font-semibold text-[var(--ink-primary)] transition-colors cursor-pointer"
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col items-center gap-4">
                <VoiceMicButton
                  isListening={answerVoice.isListening}
                  isTranscribing={answerVoice.isTranscribing}
                  onToggle={() => {
                    onStopSpeak();
                    answerVoice.startListening(false);
                  }}
                  onHdCapture={() => {
                    onStopSpeak();
                    answerVoice.startListening(true);
                  }}
                  showHdFallback={isOnline}
                  label="Or tap here and say your answer"
                  listeningLabel={language.listeningLabel}
                  accent="emerald"
                  size="lg"
                />

                {!showHint ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowHint(true);
                      onSpeak(lesson.miniQuiz[quizIndex].gentleHint, {
                        style: GRANDMA_STYLE,
                        slowOverride: true,
                      });
                    }}
                    className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2 text-base font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                  >
                    <Lightbulb className="w-5 h-5 text-amber-600" aria-hidden="true" />
                    <span>Need a gentle hint?</span>
                  </button>
                ) : (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 px-5 py-3.5 text-base text-amber-950 w-full">
                    <strong>Gentle hint:</strong> {lesson.miniQuiz[quizIndex].gentleHint}
                  </p>
                )}
              </div>
            </>
          )}

          {quizFeedback && (
            <div className="rounded-2xl bg-[var(--accent-emerald-soft)] border border-teal-300 p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-7 h-7 text-[var(--accent-emerald)] shrink-0" aria-hidden="true" />
                <span className="font-display text-2xl font-bold text-[var(--ink-primary)]">
                  {quizFeedback.correct ? 'Wonderful answer!' : 'Good try — here is the helpful takeaway'}
                </span>
              </div>

              <p className="text-lg sm:text-xl leading-relaxed text-[var(--ink-primary)]">
                {quizFeedback.message}
              </p>

              <button
                type="button"
                onClick={() => {
                  onStopSpeak();
                  if (quizIndex + 1 < lesson.miniQuiz.length) {
                    setQuizIndex((i) => i + 1);
                  } else {
                    setStage('complete');
                  }
                }}
                className="min-h-[56px] px-7 py-3 rounded-xl bg-[var(--accent-emerald)] text-white text-lg font-semibold inline-flex items-center gap-2 hover:opacity-95 cursor-pointer"
              >
                <span>
                  {quizIndex + 1 < lesson.miniQuiz.length ? 'Next Question' : 'Finish Lesson'}
                </span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Stage 4: Warm Closing & Practical Daily Tip */}
      {stage === 'complete' && lesson && (
        <div className="rounded-2xl surface-card p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-2.5 text-[var(--accent-emerald)] font-semibold">
            <HeartHandshake className="w-6 h-6" aria-hidden="true" />
            <span>
              Lesson Complete · {correctCount} of {lesson.miniQuiz.length} check-in questions right
            </span>
          </div>

          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--ink-primary)]">
            {lesson.closingBlessing}
          </h2>

          <div className="rounded-2xl bg-[var(--accent-saffron-soft)] border border-[#D95D1E]/30 p-6 space-y-2">
            <p className="text-sm font-bold text-[var(--accent-saffron)]">Daily Wellness &amp; Action Tip</p>
            <p className="text-lg sm:text-xl leading-relaxed text-[var(--ink-primary)]">
              {lesson.dailyActionTip}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 min-h-[56px] px-7 py-3 rounded-xl bg-[var(--accent-emerald)] text-white text-lg font-semibold hover:opacity-95 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              <span>Learn Another Topic</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSpeak(`${lesson.closingBlessing} ${lesson.dailyActionTip}`, {
                  style: GRANDMA_STYLE,
                  slowOverride: true,
                })
              }
              className="inline-flex items-center gap-2 min-h-[56px] px-5 py-3 rounded-xl border border-[var(--border-hairline)] text-base font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              <Volume2 className="w-5 h-5 text-[var(--accent-emerald)]" aria-hidden="true" />
              <span>Hear Tip Again</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
