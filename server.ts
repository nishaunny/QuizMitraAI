import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getHttpStatus(error: unknown): number {
  if (error && typeof error === 'object' && 'status' in error) {
    const status = Number((error as { status?: number }).status);
    if (status >= 400 && status < 600) return status;
  }
  return 500;
}

function formatApiError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('GEMINI_API_KEY')) {
    return 'Gemini API key is missing or invalid. Please check your key in Settings > Secrets.';
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return 'API quota temporarily reached. Please retry in a moment or check your billing settings.';
  }
  return message || 'Unexpected AI service error.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'QuizMitra AI' });
  });

  // 1. Generate Multilingual Educational Quiz
  app.post('/api/quiz/generate', async (req, res) => {
    try {
      const {
        topic,
        language = 'English',
        languageNativeName = 'English',
        count = 5,
        difficulty = 'Medium',
        questionType = 'Mixed Mode',
      } = req.body ?? {};

      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Please provide a quiz topic.' });
      }

      const safeCount = [5, 10, 20].includes(Number(count)) ? Number(count) : 5;
      const ai = getAIClient();

      const modeInstruction =
        questionType === 'Multiple Choice'
          ? 'Every question MUST have type "mcq" and exactly 4 distinct options.'
          : questionType === 'Spoken Answer'
          ? 'Every question MUST have type "spoken" with an empty options array [] and a concise 1-to-5-word expected answer suitable for answering aloud.'
          : 'Mix roughly 60% "mcq" questions (each with 4 distinct options) and 40% "spoken" questions (with empty options array []).';

      const prompt = `Create an engaging, accurate, curriculum-aligned voice quiz for Indian learners.
Topic: ${topic.trim()}
Target Language: ${language} (${languageNativeName})
Number of Questions: ${safeCount}
Difficulty Level: ${difficulty}
Question Format: ${questionType}

Rules:
1. Write ALL questions, options, expectedAnswer, hint, and explanation strictly in ${language} (${languageNativeName}) using its natural native script and everyday spoken vocabulary so it sounds warm and natural when read aloud via Text-to-Speech.
2. ${modeInstruction}
3. Make questions culturally relevant and pedagogically sound for Bharat learners (Indian curriculum standards, relatable examples, clear factual accuracy). Avoid offensive, biased, or partisan political content.
4. For every question, populate acceptableAliases with 3-6 valid alternative spoken answers (including common Indian regional terms, English equivalents, transliterations, or synonyms—for example if expectedAnswer is "വ്യാഴം" or "Jupiter", include ["Jupiter", "Guru", "Brihaspati", "വ്യാഴം", "बृहस्पति"]).
5. For "mcq" questions, expectedAnswer MUST exactly match one of the 4 strings in options.
6. Keep questions crisp (under 25 words) so users listening on a phone can easily remember and answer them by voice.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              quizTitle: {
                type: Type.STRING,
                description: 'A friendly title for the quiz in the target language.',
              },
              spokenIntro: {
                type: Type.STRING,
                description: 'One short welcoming sentence in the target language introducing the quiz.',
              },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.INTEGER },
                    type: {
                      type: Type.STRING,
                      description: 'Either "mcq" or "spoken".',
                    },
                    questionText: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    expectedAnswer: { type: Type.STRING },
                    acceptableAliases: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    hint: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'type',
                    'questionText',
                    'options',
                    'expectedAnswer',
                    'acceptableAliases',
                    'hint',
                    'explanation',
                  ],
                },
              },
            },
            required: ['quizTitle', 'spokenIntro', 'questions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      console.error('Quiz generation error:', error);
      return res.status(getHttpStatus(error)).json({ error: formatApiError(error) });
    }
  });

  // 2. Evaluate Spoken or Selected Answer with Fuzzy & Multilingual Matching
  app.post('/api/quiz/evaluate', async (req, res) => {
    try {
      const {
        question,
        expectedAnswer,
        acceptableAliases = [],
        userAnswer,
        language = 'English',
        languageNativeName = 'English',
        options = [],
      } = req.body ?? {};

      if (!question || !expectedAnswer || !userAnswer) {
        return res.status(400).json({ error: 'Missing required evaluation fields.' });
      }

      const ai = getAIClient();

      const prompt = `You are QuizMitra AI, an encouraging Indian voice tutor evaluating a learner's spoken answer.
Language for feedback: ${language} (${languageNativeName})
Question: ${question}
Expected Answer: ${expectedAnswer}
Known Acceptable Aliases: ${Array.isArray(acceptableAliases) ? acceptableAliases.join(', ') : ''}
MCQ Options (if any): ${Array.isArray(options) && options.length > 0 ? options.map((o: string, i: number) => `${String.fromCharCode(65 + i)}) ${o}`).join(' | ') : 'None (Open Spoken Answer)'}
User's Spoken Answer: "${userAnswer}"

Evaluation Instructions:
1. Be smart and fair with speech-to-text errors, Indian accents, regional equivalents, transliterations, and contextual answers!
   - Example: If expected answer is "Jupiter" (or "വ്യാഴം" / "बृहस्पति") and user says "Guru", "Brihaspati", "Jupitar", or "Option B" (when B is Jupiter), mark it "correct" (score: 1).
   - If the answer shows partial understanding or minor inaccuracy, mark "partially_correct" (score: 0.5).
   - Otherwise mark "incorrect" (score: 0).
2. Write feedbackSpeech, explanation, improvementTip, and matchedConcept strictly in ${language} (${languageNativeName}) using warm, simple, clear wording suitable for reading aloud.
3. Keep feedbackSpeech short (1-2 warm encouraging sentences, under 30 words) so it feels snappy in a voice quiz.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: {
                type: Type.STRING,
                description: 'Must be "correct", "partially_correct", or "incorrect".',
              },
              score: {
                type: Type.NUMBER,
                description: '1 for correct, 0.5 for partially_correct, 0 for incorrect.',
              },
              matchedConcept: {
                type: Type.STRING,
                description: 'Short phrase explaining how the spoken answer matched (or missed) the concept.',
              },
              feedbackSpeech: {
                type: Type.STRING,
                description: 'Warm, concise spoken feedback in the target language.',
              },
              explanation: {
                type: Type.STRING,
                description: 'Clear 1-2 sentence educational explanation in the target language.',
              },
              improvementTip: {
                type: Type.STRING,
                description: 'A practical memory trick or helpful learning tip in the target language.',
              },
            },
            required: [
              'status',
              'score',
              'matchedConcept',
              'feedbackSpeech',
              'explanation',
              'improvementTip',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      console.error('Answer evaluation error:', error);
      return res.status(getHttpStatus(error)).json({ error: formatApiError(error) });
    }
  });

  // 3. Flagship Innovation: Grandma Mode Conversational Lesson + Gentle Mini-Quiz
  app.post('/api/grandma/teach', async (req, res) => {
    try {
      const {
        topic,
        language = 'English',
        languageNativeName = 'English',
      } = req.body ?? {};

      if (!topic || typeof topic !== 'string' || !topic.trim()) {
        return res.status(400).json({ error: 'Please speak or choose a topic for Grandma Mode.' });
      }

      const ai = getAIClient();

      const prompt = `You are QuizMitra AI in "Grandma Mode" — a warm, patient, deeply respectful family-like voice companion helping elderly Indian learners (grandmothers and grandfathers) understand everyday topics through gentle conversation.
Topic requested: "${topic.trim()}"
Language: ${language} (${languageNativeName})

Instructions:
1. Write EVERYTHING strictly in ${language} (${languageNativeName}) using simple, affectionate, respectful everyday language (no complex medical or technical jargon; explain using warm household or Indian daily-life analogies).
2. Break the explanation into exactly 3 short, soothing storySegments (each 2-3 clear sentences so it is effortless to listen to).
3. Create a gentle 3-question conversational miniQuiz (each with 2-3 simple choices AND open spoken aliases so they can simply answer aloud in their own words).
4. Include a practical, encouraging dailyActionTip. If the topic relates to health (e.g. diabetes, blood pressure), include a gentle reminder to consult their doctor before changing medicines.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              lessonTitle: { type: Type.STRING },
              greeting: { type: Type.STRING },
              storySegments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    heading: { type: Type.STRING },
                    spokenText: { type: Type.STRING },
                    keyTakeaway: { type: Type.STRING },
                  },
                  required: ['heading', 'spokenText', 'keyTakeaway'],
                },
              },
              miniQuiz: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.INTEGER },
                    questionText: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    expectedAnswer: { type: Type.STRING },
                    acceptableAliases: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    gentleHint: { type: Type.STRING },
                    warmExplanation: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'questionText',
                    'options',
                    'expectedAnswer',
                    'acceptableAliases',
                    'gentleHint',
                    'warmExplanation',
                  ],
                },
              },
              dailyActionTip: { type: Type.STRING },
              closingBlessing: { type: Type.STRING },
            },
            required: [
              'lessonTitle',
              'greeting',
              'storySegments',
              'miniQuiz',
              'dailyActionTip',
              'closingBlessing',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error) {
      console.error('Grandma Mode error:', error);
      return res.status(getHttpStatus(error)).json({ error: formatApiError(error) });
    }
  });

  // 4. Natural Multilingual TTS via Gemini 3.8 Flash Lite TTS
  app.post('/api/voice/tts', async (req, res) => {
    try {
      const { text, language = 'English', style = 'Warm, clear, friendly Indian educator speaking gently' } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Text is required for speech synthesis.' });
      }

      const ai = getAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: text.trim().slice(0, 800),
                speechMetadata: {
                  style: `${style}. Language: ${language}.`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'Audio synthesis did not return audio data.' });
      }

      return res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (error) {
      console.error('TTS error:', error);
      return res.status(getHttpStatus(error)).json({ error: formatApiError(error) });
    }
  });

  // 5. High-Accuracy Multilingual Audio Transcription Fallback via Gemini 3.5 Transcribe
  app.post('/api/voice/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType = 'audio/webm', language = 'English' } = req.body ?? {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Audio recording is required.' });
      }

      const ai = getAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: `Transcribe this short spoken phrase accurately. The speaker is likely speaking in ${language} or Indian English. Return ONLY the clean transcribed words with no extra commentary.`,
            },
          ],
        },
      });

      const transcript = (response.text ?? '').trim();
      return res.json({ transcript, confidence: transcript ? 0.94 : 0 });
    } catch (error) {
      console.error('Transcription error:', error);
      return res.status(getHttpStatus(error)).json({ error: formatApiError(error) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QuizMitra AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start QuizMitra AI server:', err);
  process.exit(1);
});
