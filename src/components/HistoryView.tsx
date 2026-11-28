import React from 'react';
import { Mic, Play, Trash2, Trophy, WifiOff } from 'lucide-react';
import { GeneratedQuiz, QuizAttemptHistory } from '../types';
import { formatDuration } from '../utils/storage';
import { OFFLINE_STARTER_QUIZZES } from '../data/offlineQuizzes';

interface HistoryViewProps {
  history: QuizAttemptHistory[];
  cachedQuizzes: GeneratedQuiz[];
  onStartNewQuiz: () => void;
  onPlayCachedQuiz: (quiz: GeneratedQuiz) => void;
  onClearHistory: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  cachedQuizzes,
  onStartNewQuiz,
  onPlayCachedQuiz,
  onClearHistory,
}) => {
  const totalQuizzes = history.length;
  const avgAccuracy =
    totalQuizzes > 0
      ? Math.round(history.reduce((sum, h) => sum + h.percentage, 0) / totalQuizzes)
      : 0;
  const totalQuestionsAnswered = history.reduce((sum, h) => sum + h.totalQuestions, 0);
  const bestScore = totalQuizzes > 0 ? Math.max(...history.map((h) => h.percentage)) : 0;

  const allOfflineQuizzes = [
    ...cachedQuizzes,
    ...Object.values(OFFLINE_STARTER_QUIZZES).filter(
      (s) => !cachedQuizzes.some((c) => c.id === s.id)
    ),
  ];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
            Learning Progress &amp; Offline Library
          </h1>
          <p className="text-sm sm:text-base text-[var(--ink-secondary)] mt-1">
            Saved directly on your device so you can review scores and replay quizzes without internet.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewQuiz}
          className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 rounded-xl bg-[var(--accent-saffron)] hover:bg-[var(--accent-saffron-hover)] text-white text-sm font-semibold self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          <Mic className="w-4 h-4" aria-hidden="true" />
          <span>New Voice Quiz</span>
        </button>
      </div>

      {/* Aggregate Stats Strip */}
      <section aria-label="Overall progress metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Quizzes Completed', value: String(totalQuizzes) },
          { label: 'Average Accuracy', value: `${avgAccuracy}%` },
          { label: 'Best Score', value: `${bestScore}%` },
          { label: 'Questions Practiced', value: String(totalQuestionsAnswered) },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl surface-card p-5">
            <div className="text-xs font-medium text-[var(--ink-muted)]">{stat.label}</div>
            <div className="font-mono text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] tabular-nums mt-1.5">
              {stat.value}
            </div>
          </div>
        ))}
      </section>

      {/* Past Attempts */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Recent Voice Quiz Scores
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--ink-muted)] hover:text-red-700 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="rounded-2xl surface-card p-8 text-center space-y-3">
            <Trophy className="w-9 h-9 text-[var(--accent-saffron)] mx-auto" aria-hidden="true" />
            <p className="font-display text-lg font-bold text-[var(--ink-primary)]">
              Your score cards will appear here
            </p>
            <p className="text-sm text-[var(--ink-secondary)] max-w-md mx-auto">
              Complete any voice quiz to earn Beginner, Learner, Scholar, or Quiz Champion milestones.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl surface-card divide-y divide-[var(--border-hairline)] overflow-hidden">
            {history.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-[var(--ink-muted)]">
                    {item.languageName}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {item.difficulty}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {new Date(item.completedAt).toLocaleDateString()}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[var(--ink-primary)] truncate">
                    {item.quizTitle}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--accent-saffron)]">
                    {item.tier}
                  </p>
                </div>

                <div className="flex items-center gap-6 shrink-0 font-mono tabular-nums">
                  <div className="text-right">
                    <div className="text-lg font-bold text-[var(--ink-primary)]">
                      {item.percentage}%
                    </div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      {item.score}/{item.totalQuestions} · {formatDuration(item.timeTakenSec)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Cached Offline Quizzes */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
            Saved Offline Quizzes
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
            <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
            Available without data
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allOfflineQuizzes.map((quiz) => (
            <button
              key={quiz.id}
              type="button"
              onClick={() => onPlayCachedQuiz(quiz)}
              className="text-left p-5 rounded-2xl surface-card hover:border-[var(--accent-saffron)] transition-colors flex flex-col justify-between gap-4 min-h-[136px] cursor-pointer"
            >
              <div className="space-y-1">
                <p className="text-xs text-[var(--ink-muted)]">
                  {quiz.languageName} · {quiz.questions.length} Qs · {quiz.difficulty}
                </p>
                <h3 className="font-display text-lg font-bold text-[var(--ink-primary)] leading-snug">
                  {quiz.quizTitle}
                </h3>
              </div>

              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-saffron)]">
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Replay Quiz</span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
