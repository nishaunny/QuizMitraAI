import {
  AnswerEvaluation,
  DifficultyLevel,
  GeneratedQuiz,
  GrandmaLesson,
  LanguageConfig,
  QuestionCount,
  QuestionMode,
  QuizQuestion,
} from '../types';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export async function generateQuizApi(params: {
  topic: string;
  language: LanguageConfig;
  count: QuestionCount;
  difficulty: DifficultyLevel;
  questionMode: QuestionMode;
}): Promise<GeneratedQuiz> {
  const data = await postJson<{
    quizTitle: string;
    spokenIntro: string;
    questions: QuizQuestion[];
  }>('/api/quiz/generate', {
    topic: params.topic,
    language: params.language.name,
    languageNativeName: params.language.nativeName,
    count: params.count,
    difficulty: params.difficulty,
    questionType: params.questionMode,
  });

  return {
    id: `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    quizTitle: data.quizTitle || params.topic,
    spokenIntro: data.spokenIntro || '',
    topic: params.topic,
    languageCode: params.language.code,
    languageName: params.language.name,
    difficulty: params.difficulty,
    questionMode: params.questionMode,
    createdAt: Date.now(),
    questions: Array.isArray(data.questions) ? data.questions : [],
  };
}

export async function evaluateAnswerApi(params: {
  question: QuizQuestion;
  userAnswer: string;
  language: LanguageConfig;
}): Promise<AnswerEvaluation> {
  return postJson<AnswerEvaluation>('/api/quiz/evaluate', {
    question: params.question.questionText,
    expectedAnswer: params.question.expectedAnswer,
    acceptableAliases: params.question.acceptableAliases,
    userAnswer: params.userAnswer,
    language: params.language.name,
    languageNativeName: params.language.nativeName,
    options: params.question.options,
  });
}

export async function generateGrandmaLessonApi(params: {
  topic: string;
  language: LanguageConfig;
}): Promise<GrandmaLesson> {
  const data = await postJson<Omit<GrandmaLesson, 'id' | 'topic' | 'languageCode'>>(
    '/api/grandma/teach',
    {
      topic: params.topic,
      language: params.language.name,
      languageNativeName: params.language.nativeName,
    }
  );

  return {
    id: `grandma-${Date.now()}`,
    topic: params.topic,
    languageCode: params.language.code,
    ...data,
  };
}

export async function synthesizeSpeechApi(params: {
  text: string;
  language: string;
  style?: string;
}): Promise<{ audioBase64: string; mimeType: string }> {
  return postJson<{ audioBase64: string; mimeType: string }>('/api/voice/tts', params);
}

export async function transcribeAudioApi(params: {
  audioBase64: string;
  mimeType: string;
  language: string;
}): Promise<{ transcript: string; confidence: number }> {
  return postJson<{ transcript: string; confidence: number }>('/api/voice/transcribe', params);
}
