import type {
  TranscribeInput,
  TranscribeResult,
  TranscriptionProviderName,
} from "./transcription.types";

/**
 * A concrete backend that can turn a chunk of audio into text.
 * Implementations own the choice of model + auth + request shape;
 * they only surface the result (or throw) to the dispatcher.
 */
export interface TranscriptionProvider {
  readonly name: TranscriptionProviderName;
  transcribe(input: TranscribeInput): Promise<TranscribeResult>;
}
