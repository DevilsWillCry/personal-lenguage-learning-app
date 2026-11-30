import {
  AiUnavailableError,
  type LLMProvider,
  type PronunciationProvider,
  type PronunciationResult,
  type SpeechToTextProvider,
  type TextToSpeechProvider,
} from "./types";

export class NullLLMProvider implements LLMProvider {
  readonly available = false;
  async complete(): Promise<string> {
    throw new AiUnavailableError("llm");
  }
}

export class NullSpeechToTextProvider implements SpeechToTextProvider {
  readonly available = false;
  async transcribe(): Promise<string> {
    throw new AiUnavailableError("stt");
  }
}

export class NullTextToSpeechProvider implements TextToSpeechProvider {
  readonly available = false;
  async synthesize(): Promise<ArrayBuffer> {
    throw new AiUnavailableError("tts");
  }
}

export class NullPronunciationProvider implements PronunciationProvider {
  readonly available = false;
  async assess(): Promise<PronunciationResult> {
    throw new AiUnavailableError("pronunciation");
  }
}
