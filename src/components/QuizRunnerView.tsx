import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Loader2,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  AccessibilitySettings,
  AnswerEvaluation,
  GeneratedQuiz,
  LanguageConfig,
  QuizResponseRecord,
} from '../types';
import { evaluateAnswerApi } from '../utils/api';
import { evaluateAnswerLocally, formatDuration } from '../utils/storage';
import { detectVoiceCommand, useVoiceInput } from '../hooks/useVoiceInput';
import { VoiceMicButton } from './VoiceMicButton';

interface QuizRunnerViewProps {
  quiz: GeneratedQuiz;
  language: LanguageConfig;
  settings: AccessibilitySettings;
  isOnline: boolean;
  isSpeaking: boolean;
  isLoadingSpeech: boolean;
  onSpeak: (text: string, opts?: { slowOverride?: boolean }) => void;
  onStopSpeak: () => void;
  onComplete: (responses: QuizResponseRecord[], timeTakenSec: number) => void;
  onExit: () => void;
}

export const QuizRunnerView: React.FC<QuizRunnerViewProps> = ({
  quiz,
  language,
  settings,
  isOnline,
  isSpeaking,
  isLoadingSpeech,
  onSpeak,
  onStopSpeak,
  onComplete,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<QuizResponseRecord[]>([]);
  const [pendingAnswer, setPendingAnswer] = useState('');
  const [pendingConfidence, setPendingConfidence] = useState<number | null>(null);
  const [evaluation, setEvaluation] = useState<AnswerEvaluation | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const startTimeRef = useRef(Date.now());
  const currentQuestion = quiz.questions[currentIndex];
  const totalQuestions = quiz.questions.length;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const readCurrentQuestion = useCallback(
    (slowOverride?: boolean) => {
      if (!currentQuestion) return;
      const optionsText =
        currentQuestion.options.length > 0
          ? ` ${currentQuestion.options
              .map((opt, idx) => `${String.fromCharCode(65 + idx)}: ${opt}`)
              .join('. ')}.`
          : '';
      onSpeak(`${currentQuestion.questionText}${optionsText}`, { slowOverride });
    },
    [currentQuestion, onSpeak]
  );

  // Auto-speak each new question
  useEffect(() => {
    if (!currentQuestion) return;
    setPendingAnswer('');
    setPendingConfidence(null);
    setEvaluation(null);
    setShowHint(false);
    setEvalError(null);

    if (settings.autoSpeak) {
      readCurrentQuestion();
    }
    return () => {
      onStopSpeak();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, quiz.id]);

  const submitEvaluation = useCallback(
    async (answerText: string, confidenceScore: number | null) => {
      if (!currentQuestion || !answerText.trim() || isEvaluating || evaluation) return;

      onStopSpeak();
      setIsEvaluating(true);
      setEvalError(null);
      setPendingAnswer(answerText.trim());
      setPendingConfidence(confidenceScore);

      try {
        let result: AnswerEvaluation;
        if (isOnline && !quiz.isOfflineCached) {
          try {
            result = await evaluateAnswerApi({
              question: currentQuestion,
              userAnswer: answerText.trim(),
              language,
            });
          } catch (err) {
            if (!navigator.onLine) {
              result = evaluateAnswerLocally(currentQuestion, answerText.trim());
            } else {
              throw err;
            }
          }
        } else {
          result = evaluateAnswerLocally(currentQuestion, answerText.trim());
        }

        setEvaluation(result);
        setResponses((prev) => [
          ...prev,
          {
            questionId: currentQuestion.id,
            questionText: currentQuestion.questionText,
            expectedAnswer: currentQuestion.expectedAnswer,
            userAnswer: answerText.trim(),
            confidence: confidenceScore,
            evaluation: result,
          },
        ]);

        if (settings.autoSpeak && result.feedbackSpeech) {
          onSpeak(result.feedbackSpeech);
        }
      } catch (err) {
        setEvalError(
          err instanceof Error ? err.message : 'Could not evaluate your answer. Please retry.'
        );
      } finally {
        setIsEvaluating(false);
      }
    },
    [currentQuestion, evaluation, isEvaluating, isOnline, language, onSpeak, onStopSpeak, quiz.isOfflineCached, settings.autoSpeak]
  );

  const handleNext = useCallback(() => {
    onStopSpeak();
    if (currentIndex + 1 < totalQuestions) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      const totalSec = Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000));
      onComplete(responses, totalSec);
    }
  }, [currentIndex, onComplete, onStopSpeak, responses, totalQuestions]);

  const handleSkip = useCallback(() => {
    if (!currentQuestion || evaluation) return;
    onStopSpeak();
    const skippedEval: AnswerEvaluation = {
      status: 'incorrect',
      score: 0,
      matchedConcept: 'Skipped',
      feedbackSpeech: `Skipped. The answer is ${currentQuestion.expectedAnswer}.`,
      explanation: currentQuestion.explanation,
      improvementTip: currentQuestion.hint || `Remember: ${currentQuestion.expectedAnswer}`,
    };
    setPendingAnswer('(Skipped)');
    setEvaluation(skippedEval);
    setResponses((prev) => [
      ...prev,
      {
        questionId: currentQuestion.id,
        questionText: currentQuestion.questionText,
        expectedAnswer: currentQuestion.expectedAnswer,
        userAnswer: '(Skipped)',
        confidence: null,
        evaluation: skippedEval,
      },
    ]);
  }, [currentQuestion, evaluation, onStopSpeak]);

  const voice = useVoiceInput({
    language,
    isOnline,
    onFinalTranscript: (spokenText, conf) => {
      const cmd = detectVoiceCommand(spokenText);
      if (cmd === 'repeat') {
        readCurrentQuestion();
        return;
      }
      if (cmd === 'hint') {
        setShowHint(true);
        if (currentQuestion?.hint) onSpeak(currentQuestion.hint);
        return;
      }
      if (cmd === 'stop') {
        onStopSpeak();
        return;
      }
      if (cmd === 'next' && evaluation) {
        handleNext();
        return;
      }
      if (cmd === 'skip' && !evaluation) {
        handleSkip();
        return;
      }

      if (!evaluation) {
        void submitEvaluation(spokenText, conf);
      }
    },
  });

  if (!currentQuestion) {
    return null;
  }

  const progressPct = Math.round(((currentIndex + (evaluation ? 1 : 0)) / totalQuestions) * 100);

  return (
    <div className="space-y-6 pb-10 max-w-4xl mx-auto">
      {/* Progress & Meta Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)] truncate">
              {quiz.quizTitle}
              <span className="mx-2" aria-hidden="true">·</span>
              {quiz.difficulty}
            </p>
            <h1 className="font-display text-lg sm:text-xl font-bold text-[var(--ink-primary)] tabular-nums">
              Question {currentIndex + 1} of {totalQuestions}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-sm font-medium text-[var(--ink-secondary)] tabular-nums">
              {formatDuration(elapsedSec)}
            </span>
            <button
              type="button"
              onClick={() => {
                onStopSpeak();
                voice.stopListening();
                onExit();
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
            >
              Exit Quiz
            </button>
          </div>
        </div>

        {/* Clean Progress Track */}
        <div
          role="progressbar"
          aria-valuenow={currentIndex + 1}
          aria-valuemin={1}
          aria-valuemax={totalQuestions}
          aria-label={`Question ${currentIndex + 1} of ${totalQuestions}`}
          className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden"
        >
          <div
            className="h-full bg-[var(--accent-saffron)] transition-all duration-300"
            style={{ width: `${Math.max(8, progressPct)}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="rounded-2xl surface-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
          <span>
            {currentQuestion.type === 'mcq' ? 'Multiple Choice · Speak or tap' : 'Spoken Answer · Say your answer aloud'}
          </span>
          <span>
            Voice commands: &ldquo;Repeat&rdquo; · &ldquo;Hint&rdquo; · &ldquo;Skip&rdquo;
          </span>
        </div>

        <h2
          className="font-display text-2xl sm:text-3xl font-bold leading-snug text-[var(--ink-primary)]"
          aria-live="polite"
        >
          {currentQuestion.questionText}
        </h2>

        {/* Audio Playback & Hint Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => (isSpeaking ? onStopSpeak() : readCurrentQuestion(false))}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--border-hairline)]/60 text-sm font-semibold text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            {isLoadingSpeech ? (
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-saffron)]" aria-hidden="true" />
            ) : isSpeaking ? (
              <VolumeX className="w-4 h-4 text-red-600" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-[var(--accent-saffron)]" aria-hidden="true" />
            )}
            <span>{isSpeaking ? 'Stop Audio' : 'Replay Question'}</span>
          </button>

          <button
            type="button"
            onClick={() => readCurrentQuestion(true)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-sm font-medium text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            <span>Read Slowly</span>
          </button>

          {!evaluation && currentQuestion.hint && (
            <button
              type="button"
              onClick={() => {
                setShowHint(true);
                onSpeak(currentQuestion.hint);
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>Hint</span>
            </button>
          )}
        </div>

        {showHint && currentQuestion.hint && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-950">
            <span className="font-semibold">Hint: </span>
            {currentQuestion.hint}
          </div>
        )}

        {/* MCQ Options Grid (Large Touch Targets) */}
        {currentQuestion.options.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {currentQuestion.options.map((opt, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isSelected = pendingAnswer === opt;
              const isRightOption = evaluation && opt.toLowerCase() === currentQuestion.expectedAnswer.toLowerCase();

              let optStyle =
                'border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--accent-saffron)] hover:bg-[var(--accent-saffron-soft)]/50';
              if (evaluation) {
                if (isRightOption) {
                  optStyle = 'border-2 border-emerald-700 bg-emerald-50 text-emerald-950';
                } else if (isSelected && evaluation.status === 'incorrect') {
                  optStyle = 'border-2 border-red-600 bg-red-50 text-red-950';
                } else {
                  optStyle = 'border border-[var(--border-hairline)] bg-[var(--surface-card)] opacity-65';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={Boolean(evaluation) || isEvaluating}
                  onClick={() => void submitEvaluation(opt, 1)}
                  className={`min-h-[64px] p-4 rounded-xl text-left flex items-center gap-3.5 transition-all cursor-pointer disabled:cursor-default ${optStyle}`}
                >
                  <span className="w-9 h-9 rounded-lg bg-[var(--surface-subtle)] font-mono text-sm font-bold text-[var(--ink-primary)] flex items-center justify-center shrink-0">
                    {letter}
                  </span>
                  <span className="text-base sm:text-lg font-semibold leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Voice Answer Stage (Before Evaluation) */}
        {!evaluation && (
          <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col items-center space-y-4">
            <VoiceMicButton
              isListening={voice.isListening}
              isTranscribing={voice.isTranscribing}
              onToggle={() => {
                onStopSpeak();
                voice.startListening(false);
              }}
              onHdCapture={() => {
                onStopSpeak();
                voice.startListening(true);
              }}
              showHdFallback={isOnline}
              label="Tap microphone to speak your answer"
              listeningLabel={language.listeningLabel}
              accent="saffron"
              size="lg"
            />

            {(voice.interimTranscript || pendingAnswer || isEvaluating) && (
              <div className="w-full rounded-xl bg-[var(--surface-subtle)] px-4 py-3 text-center space-y-1">
                <p className="text-xs font-medium text-[var(--ink-secondary)]">
                  {isEvaluating ? 'Checking your answer with AI...' : 'Heard you say'}
                </p>
                <p className="text-lg font-semibold text-[var(--ink-primary)]">
                  {voice.interimTranscript || pendingAnswer}
                </p>
                {pendingConfidence !== null && (
                  <p className="text-xs font-mono tabular-nums text-[var(--ink-muted)]">
                    {Math.round(pendingConfidence * 100)}% recognition confidence
                  </p>
                )}
              </div>
            )}

            {(voice.error || evalError) && (
              <div role="alert" className="w-full rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 flex items-center justify-between gap-3">
                <span>{voice.error || evalError}</span>
                {evalError && pendingAnswer && (
                  <button
                    type="button"
                    onClick={() => void submitEvaluation(pendingAnswer, pendingConfidence)}
                    className="inline-flex items-center gap-1 font-semibold underline shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleSkip}
              disabled={isEvaluating}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Skip question</span>
            </button>
          </div>
        )}

        {/* Step 5: AI Answer Evaluation Feedback */}
        {evaluation && (
          <div
            aria-live="polite"
            className={`rounded-2xl p-5 sm:p-6 space-y-4 border ${
              evaluation.status === 'correct'
                ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                : evaluation.status === 'partially_correct'
                ? 'bg-amber-50/90 border-amber-300 text-amber-950'
                : 'bg-red-50/90 border-red-300 text-red-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {evaluation.status === 'correct' ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" aria-hidden="true" />
                ) : evaluation.status === 'partially_correct' ? (
                  <AlertCircle className="w-6 h-6 text-amber-700 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-6 h-6 text-red-700 shrink-0" aria-hidden="true" />
                )}
                <span className="font-display text-xl font-bold">
                  {evaluation.status === 'correct'
                    ? 'Correct'
                    : evaluation.status === 'partially_correct'
                    ? 'Partially Correct'
                    : 'Incorrect'}
                </span>
              </div>

              <div className="text-xs font-mono tabular-nums opacity-85">
                {pendingConfidence !== null && (
                  <>
                    <span>{Math.round(pendingConfidence * 100)}% voice match</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                  </>
                )}
                <span>+{evaluation.score} pt</span>
              </div>
            </div>

            <div className="space-y-1 text-sm">
              <p>
                <span className="font-semibold">Your answer: </span>
                {pendingAnswer}
                {evaluation.matchedConcept ? ` — ${evaluation.matchedConcept}` : ''}
              </p>
              {evaluation.status !== 'correct' && (
                <p>
                  <span className="font-semibold">Expected answer: </span>
                  {currentQuestion.expectedAnswer}
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-black/10 space-y-2 text-sm sm:text-base leading-relaxed">
              <p>
                <span className="font-semibold">Explanation: </span>
                {evaluation.explanation}
              </p>
              {evaluation.improvementTip && (
                <p className="text-sm opacity-90">
                  <span className="font-semibold">Tip: </span>
                  {evaluation.improvementTip}
                </p>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleNext}
                className="flex-1 sm:flex-none min-h-[52px] px-7 py-3 rounded-xl bg-[var(--ink-primary)] text-white text-base font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>
                  {currentIndex + 1 < totalQuestions ? 'Next Question' : 'View Score Card'}
                </span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onSpeak(evaluation.feedbackSpeech || evaluation.explanation)}
                className="min-h-[52px] px-4 py-3 rounded-xl bg-white/80 border border-black/15 text-sm font-semibold text-[var(--ink-primary)] inline-flex items-center gap-2 hover:bg-white transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>Hear Feedback</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
