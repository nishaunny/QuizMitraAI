import { useCallback, useEffect, useRef, useState } from 'react';
import { LanguageConfig } from '../types';
import { transcribeAudioApi } from '../utils/api';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  }
}

export type VoiceCommand = 'repeat' | 'next' | 'skip' | 'hint' | 'stop' | null;

export function detectVoiceCommand(text: string): VoiceCommand {
  const lower = text.toLowerCase().trim();
  if (/^(repeat|again|say again|replay|फिर से|दोबारा|വീണ്ടും|மீண்டும்)$/.test(lower)) {
    return 'repeat';
  }
  if (/^(next|next question|continue|आगे|अगला|അടുത്തത്|அடுத்தது)$/.test(lower)) {
    return 'next';
  }
  if (/^(skip|pass|छोड़ो|സ്കിപ്പ്)$/.test(lower)) {
    return 'skip';
  }
  if (/^(hint|help|clue|सुझाव|സൂചന)$/.test(lower)) {
    return 'hint';
  }
  if (/^(stop|quiet|mute|रुको|നിർത്തൂ)$/.test(lower)) {
    return 'stop';
  }
  return null;
}

interface UseVoiceInputOptions {
  language: LanguageConfig;
  isOnline: boolean;
  onFinalTranscript?: (transcript: string, confidence: number) => void;
}

export function useVoiceInput({
  language,
  isOnline,
  onFinalTranscript,
}: UseVoiceInputOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [captureMode, setCaptureMode] = useState<'webspeech' | 'recorder'>('webspeech');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const onFinalRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  const hasWebSpeech =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const stopMediaTracks = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      stopListening();
      stopMediaTracks();
    };
  }, [stopListening, stopMediaTracks]);

  const startRecorderCapture = useCallback(async () => {
    if (!isOnline) {
      setError('Voice recording transcription requires an internet connection on this browser.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone access is not available in this browser.');
      return;
    }

    try {
      setError(null);
      setInterimTranscript('');
      setCaptureMode('recorder');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stopMediaTracks();
        setIsListening(false);
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 400) return;

        setIsTranscribing(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const res = typeof reader.result === 'string' ? reader.result : '';
              resolve(res.split(',')[1] || '');
            };
            reader.onerror = () => reject(new Error('Failed to read audio'));
            reader.readAsDataURL(blob);
          });

          const result = await transcribeAudioApi({
            audioBase64: base64,
            mimeType,
            language: `${language.name} (${language.nativeName})`,
          });

          if (result.transcript) {
            setTranscript(result.transcript);
            setConfidence(result.confidence || 0.92);
            onFinalRef.current?.(result.transcript, result.confidence || 0.92);
          } else {
            setError('Could not hear speech clearly. Please tap the mic and try again.');
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
    } catch {
      setError('Microphone permission was denied. Please allow microphone access to speak.');
      setIsListening(false);
    }
  }, [isOnline, language.name, language.nativeName, stopMediaTracks]);

  const startListening = useCallback(
    (preferRecorder = false) => {
      setError(null);
      setInterimTranscript('');

      if (isListening) {
        stopListening();
        return;
      }

      if (preferRecorder || !hasWebSpeech) {
        void startRecorderCapture();
        return;
      }

      const SpeechRecognitionCtor =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognitionCtor) {
        void startRecorderCapture();
        return;
      }

      try {
        setCaptureMode('webspeech');
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = language.speechLocale;
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 3;

        let finalText = '';
        let finalConfidence = 0.88;

        recognition.onstart = () => {
          setIsListening(true);
          setError(null);
        };

        recognition.onresult = (event) => {
          let interim = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const alt = res[0];
            if (!alt) continue;
            if (res.isFinal) {
              finalText = `${finalText} ${alt.transcript}`.trim();
              finalConfidence = alt.confidence > 0 ? alt.confidence : 0.89;
            } else {
              interim = `${interim} ${alt.transcript}`.trim();
            }
          }
          if (interim) setInterimTranscript(interim);
          if (finalText) {
            setTranscript(finalText);
            setConfidence(finalConfidence);
          }
        };

        recognition.onerror = (ev) => {
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setError('Microphone access is blocked. Please allow microphone permission in your browser.');
          } else if (ev.error === 'no-speech') {
            setError('No speech detected. Tap the microphone and speak clearly.');
          } else if (ev.error === 'network' && isOnline) {
            // Seamlessly switch to AI audio capture fallback
            void startRecorderCapture();
            return;
          } else if (ev.error !== 'aborted') {
            setError('Voice recognition paused. You can try again or use HD Voice Capture.');
          }
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
          setInterimTranscript('');
          if (finalText) {
            onFinalRef.current?.(finalText, finalConfidence);
          }
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        void startRecorderCapture();
      }
    },
    [hasWebSpeech, isListening, isOnline, language.speechLocale, startRecorderCapture, stopListening]
  );

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setConfidence(null);
    setError(null);
  }, []);

  return {
    isListening,
    isTranscribing,
    transcript,
    interimTranscript,
    confidence,
    error,
    captureMode,
    hasWebSpeech,
    startListening,
    stopListening,
    resetTranscript,
    setTranscript,
  };
}
