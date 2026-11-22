import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from "expo-av";
import { Platform } from "react-native";
import { prefetchKidVoice, speakWord, stopSpeaking, type SpeakProfile } from "./speech";
import { playWordWithFallback } from "./word-audio-playback";

export {
  audioFileSlug,
  expectedGrade1AudioPath,
  isLegacyPlaceholderAudioUrl,
  isUsableRecordedAudioUrl,
  mediaOriginFromApiUrl,
  resolvePlayableAudioUrl,
} from "./word-audio-url";
export { playWordWithFallback } from "./word-audio-playback";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "https://api.siwiapp.shop/api";

export type PlayWordSoundOptions = {
  text: string;
  audioUrl?: string | null;
  profile?: SpeakProfile;
  /** Injected for unit tests — return false to force TTS. */
  playRecorded?: (uri: string) => Promise<boolean>;
};

let currentSound: Audio.Sound | null = null;
let playGeneration = 0;
let audioModeReady = false;

async function ensureAudioMode() {
  if (audioModeReady) return;
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    interruptionModeIOS: InterruptionModeIOS.DuckOthers,
    interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
    shouldDuckAndroid: true,
    playThroughEarpieceAndroid: false,
  });
  audioModeReady = true;
}

async function unloadCurrentSound() {
  if (!currentSound) return;
  const s = currentSound;
  currentSound = null;
  try {
    await s.stopAsync();
  } catch {
    /* ignore */
  }
  try {
    await s.unloadAsync();
  } catch {
    /* ignore */
  }
}

/** Stop any in-flight recorded clip and TTS (prevents overlap). */
export async function stopWordSound() {
  playGeneration += 1;
  stopSpeaking();
  await unloadCurrentSound();
}

async function playRecordedUri(uri: string): Promise<boolean> {
  await ensureAudioMode();
  playGeneration += 1;
  const gen = playGeneration;
  stopSpeaking();
  await unloadCurrentSound();
  try {
    const { sound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true, progressUpdateIntervalMillis: 250 }
    );
    if (gen !== playGeneration) {
      await sound.unloadAsync().catch(() => undefined);
      return false;
    }
    currentSound = sound;
    sound.setOnPlaybackStatusUpdate((status) => {
      if (!status.isLoaded) {
        if ("error" in status && status.error) {
          void (async () => {
            if (currentSound === sound) currentSound = null;
            try {
              await sound.unloadAsync();
            } catch {
              /* ignore */
            }
          })();
        }
        return;
      }
      if (status.didJustFinish) {
        if (currentSound === sound) currentSound = null;
        void sound.unloadAsync().catch(() => undefined);
      }
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Playback priority:
 * 1) Recorded audio from audioUrl (when usable)
 * 2) On-device TTS fallback (existing speakWord)
 */
export async function playWordSound(options: PlayWordSoundOptions): Promise<"recorded" | "tts"> {
  return playWordWithFallback({
    text: options.text,
    audioUrl: options.audioUrl,
    apiUrl: API_URL,
    playRecorded: options.playRecorded ?? playRecordedUri,
    playTts: (text) => speakWord(text, { profile: options.profile ?? "kid" }),
    stopAll: stopWordSound,
  });
}

/** Warm TTS voices; recorded clips load on demand. */
export function prefetchWordAudio() {
  prefetchKidVoice();
  if (Platform.OS !== "web") {
    void ensureAudioMode().catch(() => undefined);
  }
}
