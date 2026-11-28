import {
  AccessibilitySettings,
  AnswerEvaluation,
  GamificationTier,
  GeneratedQuiz,
  LanguageCode,
  QuizAttemptHistory,
  QuizQuestion,
} from '../types';

const KEYS = {
  LANGUAGE: 'quizmitra_language_v1',
  SETTINGS: 'quizmitra_a11y_v1',
  HISTORY: 'quizmitra_history_v1',
  CACHED_QUIZZES: 'quizmitra_cached_quizzes_v1',
};

export const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  largeFont: false,
  highContrast: false,
  slowSpeech: false,
  autoSpeak: true,
  voiceEngine: 'ai',
};

export function loadLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(KEYS.LANGUAGE) as LanguageCode | null;
    return saved || 'hi';
  } catch {
    return 'hi';
  }
}

export function saveLanguage(code: LanguageCode): void {
  try {
    localStorage.setItem(KEYS.LANGUAGE, code);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAccessibilitySettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_ACCESSIBILITY;
    return { ...DEFAULT_ACCESSIBILITY, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ACCESSIBILITY;
  }
}

export function saveAccessibilitySettings(settings: AccessibilitySettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadHistory(): QuizAttemptHistory[] {
  try {
    const raw = localStorage.getItem(KEYS.HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttemptToHistory(attempt: QuizAttemptHistory): QuizAttemptHistory[] {
  const existing = loadHistory();
  const updated = [attempt, ...existing].slice(0, 40);
  try {
    localStorage.setItem(KEYS.HISTORY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearHistoryStorage(): void {
  try {
    localStorage.removeItem(KEYS.HISTORY);
  } catch {
    // Ignore
  }
}

export function loadCachedQuizzes(): GeneratedQuiz[] {
  try {
    const raw = localStorage.getItem(KEYS.CACHED_QUIZZES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQuizToOfflineCache(quiz: GeneratedQuiz): GeneratedQuiz[] {
  const existing = loadCachedQuizzes().filter((q) => q.id !== quiz.id);
  const updated = [{ ...quiz, isOfflineCached: true }, ...existing].slice(0, 12);
  try {
    localStorage.setItem(KEYS.CACHED_QUIZZES, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function computeTier(percentage: number): GamificationTier {
  if (percentage >= 90) return 'Quiz Champion';
  if (percentage >= 70) return 'Scholar';
  if (percentage >= 45) return 'Learner';
  return 'Beginner';
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[.,!?;:'"()\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function evaluateAnswerLocally(
  question: QuizQuestion,
  userAnswer: string
): AnswerEvaluation {
  const normUser = normalizeText(userAnswer);
  const candidates = [question.expectedAnswer, ...(question.acceptableAliases || [])]
    .map(normalizeText)
    .filter(Boolean);

  // Also check if user said "option a / b / c / d" or "1 / 2 / 3 / 4"
  if (question.options.length > 0) {
    const expectedIndex = question.options.findIndex(
      (opt) => normalizeText(opt) === normalizeText(question.expectedAnswer)
    );
    if (expectedIndex >= 0) {
      const letter = String.fromCharCode(97 + expectedIndex); // a, b, c, d
      const num = String(expectedIndex + 1);
      candidates.push(letter, `option ${letter}`, `choice ${letter}`, num, `option ${num}`);
    }
  }

  let bestDistance = Infinity;
  let exactOrSubstring = false;

  for (const cand of candidates) {
    if (!cand) continue;
    if (normUser === cand || normUser.includes(cand) || (cand.length > 3 && cand.includes(normUser))) {
      exactOrSubstring = true;
      break;
    }
    const dist = levenshtein(normUser, cand);
    if (dist < bestDistance) bestDistance = dist;
  }

  const maxLen = Math.max(normUser.length, normalizeText(question.expectedAnswer).length, 1);
  const similarity = 1 - bestDistance / maxLen;

  if (exactOrSubstring || similarity >= 0.78) {
    return {
      status: 'correct',
      score: 1,
      matchedConcept: `Matched "${question.expectedAnswer}"`,
      feedbackSpeech: `Correct! ${question.explanation}`,
      explanation: question.explanation,
      improvementTip: 'Great recall! Keep practicing by speaking answers aloud.',
    };
  }

  if (similarity >= 0.52) {
    return {
      status: 'partially_correct',
      score: 0.5,
      matchedConcept: `Close to "${question.expectedAnswer}"`,
      feedbackSpeech: `Very close! The expected answer is ${question.expectedAnswer}. ${question.explanation}`,
      explanation: question.explanation,
      improvementTip: `Remember the key term: ${question.expectedAnswer}.`,
    };
  }

  return {
    status: 'incorrect',
    score: 0,
    matchedConcept: `Expected "${question.expectedAnswer}"`,
    feedbackSpeech: `Not quite. The right answer is ${question.expectedAnswer}. ${question.explanation}`,
    explanation: question.explanation,
    improvementTip: question.hint || `Review "${question.expectedAnswer}" once more.`,
  };
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}
