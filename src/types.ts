export type LanguageCode =
  | 'hi'
  | 'ml'
  | 'ta'
  | 'te'
  | 'kn'
  | 'bn'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'en';

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  nativeName: string;
  speechLocale: string;
  regionLabel: string;
  greeting: string;
  topicPrompt: string;
  tapToSpeakLabel: string;
  listeningLabel: string;
  grandmaGreeting: string;
  grandmaPrompt: string;
  quickTopics: {
    id: string;
    label: string;
    englishTopic: string;
    category: string;
  }[];
  grandmaTopics: {
    id: string;
    label: string;
    englishTopic: string;
  }[];
}

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';
export type QuestionCount = 5 | 10 | 20;
export type QuestionMode = 'Multiple Choice' | 'Spoken Answer' | 'Mixed Mode';
export type AppTab = 'home' | 'quiz' | 'grandma' | 'history';

export interface QuizQuestion {
  id: number;
  type: 'mcq' | 'spoken';
  questionText: string;
  options: string[];
  expectedAnswer: string;
  acceptableAliases: string[];
  hint: string;
  explanation: string;
}

export interface GeneratedQuiz {
  id: string;
  quizTitle: string;
  spokenIntro: string;
  topic: string;
  languageCode: LanguageCode;
  languageName: string;
  difficulty: DifficultyLevel;
  questionMode: QuestionMode;
  createdAt: number;
  questions: QuizQuestion[];
  isOfflineCached?: boolean;
}

export interface AnswerEvaluation {
  status: 'correct' | 'partially_correct' | 'incorrect';
  score: number;
  matchedConcept: string;
  feedbackSpeech: string;
  explanation: string;
  improvementTip: string;
}

export interface QuizResponseRecord {
  questionId: number;
  questionText: string;
  expectedAnswer: string;
  userAnswer: string;
  confidence: number | null;
  evaluation: AnswerEvaluation;
}

export type GamificationTier =
  | 'Quiz Champion'
  | 'Scholar'
  | 'Learner'
  | 'Beginner';

export interface QuizAttemptHistory {
  id: string;
  quizTitle: string;
  topic: string;
  languageCode: LanguageCode;
  languageName: string;
  difficulty: DifficultyLevel;
  totalQuestions: number;
  correctCount: number;
  partialCount: number;
  wrongCount: number;
  score: number;
  percentage: number;
  timeTakenSec: number;
  tier: GamificationTier;
  completedAt: number;
  responses: QuizResponseRecord[];
}

export interface GrandmaStorySegment {
  heading: string;
  spokenText: string;
  keyTakeaway: string;
}

export interface GrandmaMiniQuestion {
  id: number;
  questionText: string;
  options: string[];
  expectedAnswer: string;
  acceptableAliases: string[];
  gentleHint: string;
  warmExplanation: string;
}

export interface GrandmaLesson {
  id: string;
  topic: string;
  languageCode: LanguageCode;
  lessonTitle: string;
  greeting: string;
  storySegments: GrandmaStorySegment[];
  miniQuiz: GrandmaMiniQuestion[];
  dailyActionTip: string;
  closingBlessing: string;
}

export interface AccessibilitySettings {
  largeFont: boolean;
  highContrast: boolean;
  slowSpeech: boolean;
  autoSpeak: boolean;
  voiceEngine: 'ai' | 'device';
}
