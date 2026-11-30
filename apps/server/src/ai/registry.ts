import type { Env } from "../env";
import {
  NullLLMProvider,
  NullPronunciationProvider,
  NullSpeechToTextProvider,
  NullTextToSpeechProvider,
} from "./null-providers";
import type {
  AiCapabilities,
  LLMProvider,
  PronunciationProvider,
  SpeechToTextProvider,
  TextToSpeechProvider,
} from "./types";

export type AiProviders = {
  llm: LLMProvider;
  stt: SpeechToTextProvider;
  tts: TextToSpeechProvider;
  pronunciation: PronunciationProvider;
};

/** Phase 1: every provider is the null implementation. Phase 2 picks real ones from env. */
export function getAiProviders(_env: Env): AiProviders {
  return {
    llm: new NullLLMProvider(),
    stt: new NullSpeechToTextProvider(),
    tts: new NullTextToSpeechProvider(),
    pronunciation: new NullPronunciationProvider(),
  };
}

export function getAiCapabilities(env: Env): AiCapabilities {
  const p = getAiProviders(env);
  return {
    llm: p.llm.available,
    stt: p.stt.available,
    tts: p.tts.available,
    pronunciation: p.pronunciation.available,
  };
}
