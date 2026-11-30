import type { AiCapabilities } from "@lla/shared";
export class AiUnavailableError extends Error {
  constructor(capability: string) {
    super(`AI capability "${capability}" is not available`);
    this.name = "AiUnavailableError";
  }
}

export interface LLMProvider {
  readonly available: boolean;
  complete(prompt: string, opts?: { system?: string }): Promise<string>;
}

export interface SpeechToTextProvider {
  readonly available: boolean;
  transcribe(audio: ArrayBuffer, opts?: { language?: string }): Promise<string>;
}

export interface TextToSpeechProvider {
  readonly available: boolean;
  synthesize(text: string, opts?: { voice?: string }): Promise<ArrayBuffer>;
}

export interface PronunciationResult {
  score: number;
  details?: unknown;
}

export interface PronunciationProvider {
  readonly available: boolean;
  assess(audio: ArrayBuffer, referenceText: string): Promise<PronunciationResult>;
}

export type { AiCapabilities };
