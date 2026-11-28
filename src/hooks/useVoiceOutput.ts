import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilitySettings, LanguageConfig } from '../types';
import { synthesizeSpeechApi } from '../utils/api';

const audioCache = new Map<string, string>();

interface SpeakOptions {
  style?: string;
  slowOverride?: boolean;
  languageOverride?: LanguageConfig;
  onEnd?: () => void;
}

export function useVoiceOutput(
  language: LanguageConfig,
  settings: AccessibilitySettings,
  isOnline: boolean
) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingSpeech, setIsLoadingSpeech] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestIdRef = useRef(0);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsLoadingSpeech(false);
  }, []);

  useEffect(() => {
    return () => stop();
  }, [stop]);

  const speakWithBrowser = useCallback(
    (text: string, slow: boolean, targetLang: LanguageConfig, onEnd?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsSpeaking(false);
        onEnd?.();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = targetLang.speechLocale;
      utterance.rate = slow ? 0.78 : 0.96;
      utterance.pitch = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const langPrefix = targetLang.speechLocale.split('-')[0].toLowerCase();
      const exactVoice = voices.find(
        (v) => v.lang.toLowerCase() === targetLang.speechLocale.toLowerCase()
      );
      const prefixVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith(langPrefix)
      );
      const indianEnglish = voices.find((v) =>
        v.lang.toLowerCase().includes('en-in')
      );
      if (exactVoice) utterance.voice = exactVoice;
      else if (prefixVoice) utterance.voice = prefixVoice;
      else if (indianEnglish) utterance.voice = indianEnglish;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        onEnd?.();
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        onEnd?.();
      };

      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const speak = useCallback(
    async (text: string, options: SpeakOptions = {}) => {
      const cleanText = text.trim();
      if (!cleanText) return;

      stop();
      const currentReq = ++requestIdRef.current;
      const slow = options.slowOverride ?? settings.slowSpeech;
      const targetLang = options.languageOverride ?? language;

      // Offline or user explicitly selected fast device TTS
      if (!isOnline || settings.voiceEngine === 'device') {
        speakWithBrowser(cleanText, slow, targetLang, options.onEnd);
        return;
      }

      const style =
        options.style ||
        (slow
          ? 'Gentle, warm, unhurried Indian educator speaking slowly and clearly'
          : 'Warm, encouraging, natural Indian educator speaking clearly');
      const cacheKey = `${targetLang.code}|${style}|${cleanText}`;

      try {
        let base64Audio = audioCache.get(cacheKey);
        if (!base64Audio) {
          setIsLoadingSpeech(true);
          const result = await synthesizeSpeechApi({
            text: cleanText,
            language: `${targetLang.name} (${targetLang.nativeName})`,
            style,
          });
          if (currentReq !== requestIdRef.current) return;
          base64Audio = result.audioBase64;
          if (audioCache.size > 40) {
            const firstKey = audioCache.keys().next().value;
            if (firstKey) audioCache.delete(firstKey);
          }
          audioCache.set(cacheKey, base64Audio);
        }

        if (currentReq !== requestIdRef.current) return;
        setIsLoadingSpeech(false);

        const audio = new Audio(`data:audio/wav;base64,${base64Audio}`);
        audio.playbackRate = slow ? 0.86 : 1.0;
        audioRef.current = audio;

        audio.onplay = () => {
          if (currentReq === requestIdRef.current) setIsSpeaking(true);
        };
        audio.onended = () => {
          if (currentReq === requestIdRef.current) {
            setIsSpeaking(false);
            options.onEnd?.();
          }
        };
        audio.onerror = () => {
          if (currentReq === requestIdRef.current) {
            setIsSpeaking(false);
            speakWithBrowser(cleanText, slow, targetLang, options.onEnd);
          }
        };

        await audio.play();
      } catch {
        if (currentReq !== requestIdRef.current) return;
        setIsLoadingSpeech(false);
        speakWithBrowser(cleanText, slow, targetLang, options.onEnd);
      }
    },
    [isOnline, language, settings.slowSpeech, settings.voiceEngine, speakWithBrowser, stop]
  );

  return {
    speak,
    stop,
    isSpeaking,
    isLoadingSpeech,
  };
}
