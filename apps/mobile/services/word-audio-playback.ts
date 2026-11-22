import { resolvePlayableAudioUrl } from "./word-audio-url";

/**
 * Pure playback priority (injectable) for unit tests without React Native / expo-av.
 * 1) recorded audioUrl  2) TTS fallback
 */
export async function playWordWithFallback(options: {
  text: string;
  audioUrl?: string | null;
  apiUrl: string;
  playRecorded: (uri: string) => Promise<boolean>;
  playTts: (text: string) => Promise<void>;
  stopAll?: () => Promise<void> | void;
}): Promise<"recorded" | "tts"> {
  const text = options.text.trim();
  if (!text) {
    await options.playTts("");
    return "tts";
  }

  const uri = resolvePlayableAudioUrl(options.audioUrl, options.apiUrl);
  if (uri) {
    const ok = await options.playRecorded(uri);
    if (ok) return "recorded";
  }

  await options.stopAll?.();
  await options.playTts(text);
  return "tts";
}
