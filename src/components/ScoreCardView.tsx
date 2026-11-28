import React, { useEffect } from 'react';
import {
  Award,
  CheckCircle2,
  HeartHandshake,
  Mic,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { LanguageConfig, QuizAttemptHistory } from '../types';
import { formatDuration } from '../utils/storage';

interface ScoreCardViewProps {
  attempt: QuizAttemptHistory;
  language: LanguageConfig;
  autoSpeak: boolean;
  onSpeak: (text: string) => void;
  onNewQuiz: () => void;
  onRetryQuiz: () => void;
  onOpenGrandmaMode: () => void;
}

const TROPHY_IMG = '/src/assets/images/trophy_bharat_champion_1795849267431.jpg';

const TIER_DESCRIPTION: Record<QuizAttemptHistory['tier'], string> = {
  'Quiz Champion': 'Outstanding mastery! You answered with remarkable clarity and confidence.',
  Scholar: 'Strong command of the topic. A quick revision of missed questions will make it perfect.',
  Learner: 'Good steady progress! Keep practicing aloud to sharpen recall.',
  Beginner: 'A brave start! Listen to the explanations and try one more round.',
};

export const ScoreCardView: React.FC<ScoreCardViewProps> = ({
  attempt,
  language,
  autoSpeak,
  onSpeak,
  onNewQuiz,
  onRetryQuiz,
  onOpenGrandmaMode,
}) => {
  const spokenSummary = `Well done! You completed ${attempt.quizTitle}. You scored ${attempt.score} out of ${attempt.totalQuestions}, which is ${attempt.percentage} percent, earning the ${attempt.tier} honor.`;

  useEffect(() => {
    if (autoSpeak) {
      onSpeak(spokenSummary);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt.id]);

  return (
    <div className="space-y-8 pb-10 max-w-4xl mx-auto">
      {/* Celebratory Header Card */}
      <section className="rounded-2xl surface-card p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-4 flex justify-center">
          <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-2xl overflow-hidden bg-[#FFF7ED] border border-[var(--border-hairline)]">
            <img
              src={TROPHY_IMG}
              alt={`${attempt.tier} celebratory lotus scholar medallion`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="md:col-span-8 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-saffron)]">
            {attempt.tier === 'Quiz Champion' ? (
              <Trophy className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Award className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{attempt.tier}</span>
            <span className="text-[var(--ink-muted)] font-normal" aria-hidden="true">·</span>
            <span className="text-[var(--ink-secondary)] font-normal">
              {attempt.languageName} · {attempt.difficulty}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--ink-primary)]">
            {attempt.percentage}% Accuracy — {attempt.quizTitle}
          </h1>

          <p className="text-base text-[var(--ink-secondary)] leading-relaxed">
            {TIER_DESCRIPTION[attempt.tier]}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onNewQuiz}
              className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--accent-saffron)] hover:bg-[var(--accent-saffron-hover)] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
              <span>New Voice Quiz</span>
            </button>

            <button
              type="button"
              onClick={onRetryQuiz}
              className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-sm font-semibold text-[var(--ink-primary)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Retry Quiz</span>
            </button>

            <button
              type="button"
              onClick={() => onSpeak(spokenSummary)}
              className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] text-sm font-medium text-[var(--ink-primary)] transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4 text-[var(--accent-saffron)]" aria-hidden="true" />
              <span>Hear Summary</span>
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width 6-Metric Strip (Tabular Numerals) */}
      <section aria-label="Quiz score breakdown" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Score', value: `${attempt.score} / ${attempt.totalQuestions}` },
          { label: 'Percentage', value: `${attempt.percentage}%` },
          {
            label: 'Accuracy',
            value: `${Math.round((attempt.correctCount / Math.max(attempt.totalQuestions, 1)) * 100)}%`,
          },
          { label: 'Time Taken', value: formatDuration(attempt.timeTakenSec) },
          { label: 'Right', value: String(attempt.correctCount) },
          { label: 'Wrong', value: String(attempt.wrongCount) },
        ].map((metric) => (
          <div key={metric.label} className="rounded-xl surface-card p-4 text-center">
            <div className="text-xs font-medium text-[var(--ink-muted)]">{metric.label}</div>
            <div className="font-mono text-xl sm:text-2xl font-bold text-[var(--ink-primary)] tabular-nums mt-1">
              {metric.value}
            </div>
          </div>
        ))}
      </section>

      {/* Tier Progression Ladder */}
      <section className="rounded-2xl surface-card p-5 sm:p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-[var(--ink-primary)]">
          Learning Milestone Ladder
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(
            [
              { tier: 'Beginner', range: '0 – 44%' },
              { tier: 'Learner', range: '45 – 69%' },
              { tier: 'Scholar', range: '70 – 89%' },
              { tier: 'Quiz Champion', range: '90 – 100%' },
            ] as const
          ).map((item) => {
            const active = attempt.tier === item.tier;
            return (
              <div
                key={item.tier}
                className={`p-3.5 rounded-xl border ${
                  active
                    ? 'bg-[var(--accent-saffron-soft)] border-[var(--accent-saffron)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 opacity-70'
                }`}
              >
                <div className="text-sm font-bold text-[var(--ink-primary)]">{item.tier}</div>
                <div className="text-xs font-mono tabular-nums text-[var(--ink-secondary)] mt-0.5">
                  {item.range}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Question-by-Question Review */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Answer Review ({language.name})
          </h2>
          <button
            type="button"
            onClick={onOpenGrandmaMode}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-emerald)] hover:underline cursor-pointer"
          >
            <HeartHandshake className="w-4 h-4" aria-hidden="true" />
            <span>Try Grandma Mode</span>
          </button>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] rounded-2xl surface-card overflow-hidden">
          {attempt.responses.map((rec, idx) => (
            <div key={`${rec.questionId}-${idx}`} className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-base text-[var(--ink-primary)]">
                  {idx + 1}. {rec.questionText}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold shrink-0">
                  {rec.evaluation.status === 'correct' ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span className="text-emerald-800">Correct</span>
                    </>
                  ) : rec.evaluation.status === 'partially_correct' ? (
                    <span className="text-amber-800">Partial</span>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 text-red-700" aria-hidden="true" />
                      <span className="text-red-800">Incorrect</span>
                    </>
                  )}
                </span>
              </div>

              <div className="text-sm text-[var(--ink-secondary)] flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  <strong className="text-[var(--ink-primary)]">Spoken:</strong> {rec.userAnswer}
                </span>
                <span>
                  <strong className="text-[var(--ink-primary)]">Expected:</strong> {rec.expectedAnswer}
                </span>
              </div>

              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
                {rec.evaluation.explanation}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
