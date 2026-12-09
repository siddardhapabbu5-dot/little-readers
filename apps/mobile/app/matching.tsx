import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card, ErrorText, ProgressBar, SoftButton } from "../components/ui";
import { IconButton, KidsHeader, SkyBackground } from "../components/kids";
import { art } from "../components/illustrations";
import { AuthGate } from "../components/AuthGate";
import { CertificateEarned, type EarnedCertificate } from "../components/CertificateEarned";
import { ChallengePointsEarned, type ChallengeResult } from "../components/ChallengePointsEarned";
import { ApiError } from "../services/api";
import { apiRequest, isPreviewChild } from "../services/learning-session";
import { ROLE_SETS } from "../services/auth-errors";
import {
  ensureStudentDeviceBound,
  isDeviceRegistrationError,
} from "../services/student-device";
import {
  matchingRowMetrics,
  progressAfterCorrectMatch,
  resolveTileTap,
} from "../services/matching-board-state";
import { VocabVisual } from "../components/VocabVisual";
import { playOptionVisual } from "../services/emoji";
import { speakWord } from "../services/speech";
import { colors, radii, shadow } from "../theme";

export { matchingRowMetrics };

type WordQ = {
  index: number;
  word: {
    id: string;
    text: string;
    meaning: string;
    emoji: string;
  };
};

type SessionPayload = {
  sessionId: string;
  category: { id?: string; label: string; emoji: string };
  questions: WordQ[];
};

type ResultsPayload = {
  childName: string;
  category: { label: string; emoji: string; id: string };
  questionsAttempted: number;
  correctAnswers: number;
  points: number;
  stars: number;
  accuracy: number;
  wordsLearned: number;
  newCertificates?: EarnedCertificate[];
  challenge?: ChallengeResult;
};

type Tile =
  | { kind: "word"; id: string; wordId: string; label: string }
  | {
      kind: "emoji";
      id: string;
      wordId: string;
      label: string;
      imageUrl?: string | null;
      letter?: string;
      visualKind?: "image" | "emoji" | "letter";
    };

export default function MatchingScreen() {
  const router = useRouter();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const metrics = useMemo(
    () => matchingRowMetrics(windowWidth, windowHeight),
    [windowWidth, windowHeight]
  );
  const params = useLocalSearchParams<{
    categoryId?: string;
    childId: string;
    title?: string;
    mix?: string;
    surprise?: string;
  }>();

  const [session, setSession] = useState<SessionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ResultsPayload | null>(null);
  const [selected, setSelected] = useState<Tile | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const startedAt = useRef(Date.now());
  const locked = useRef(new Set<string>());

  const words = useMemo(
    () =>
      (session?.questions ?? []).map((q) => {
        const visual = playOptionVisual({
          text: q.word.text,
          emoji: q.word.emoji,
          imageUrl: (q.word as { imageUrl?: string | null }).imageUrl,
          wordId: q.word.id,
        });
        return {
          ...q.word,
          emoji: visual.emoji,
          imageUrl: visual.imageUrl,
          letter: visual.letter,
          visualKind: visual.kind,
        };
      }),
    [session]
  );

  const tiles = useMemo(() => {
    const left: Tile[] = words.map((w) => ({
      kind: "word",
      id: `w-${w.id}`,
      wordId: w.id,
      label: w.text,
    }));
    const right: Tile[] = words.map((w) => ({
      kind: "emoji",
      id: `e-${w.id}`,
      wordId: w.id,
      label: w.emoji,
      imageUrl: w.imageUrl,
      letter: w.letter,
      visualKind: w.visualKind,
    }));
    return {
      left: shuffle(left),
      right: shuffle(right),
    };
  }, [words]);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        if (!params.childId || (!params.categoryId && !params.mix)) {
          throw new Error("Missing child or category");
        }
        // Student Architecture B: Games → Matching can skip Learn focus bind.
        try {
          await ensureStudentDeviceBound();
        } catch (bindErr) {
          if (
            bindErr instanceof ApiError &&
            (bindErr.code === "DEVICE_ALREADY_REGISTERED" ||
              (bindErr.details &&
                typeof bindErr.details === "object" &&
                "code" in bindErr.details &&
                String((bindErr.details as { code?: string }).code) ===
                  "DEVICE_ALREADY_REGISTERED"))
          ) {
            throw bindErr;
          }
        }
        const startBody = {
          childId: params.childId,
          ...(params.mix ? { mix: params.mix } : { categoryId: params.categoryId }),
          activityMode: "MATCHING" as const,
          questionCount: 6,
          resume: false,
          ...(params.surprise === "1" ? { surprise: true } : {}),
        };
        let data: SessionPayload;
        try {
          data = await apiRequest<SessionPayload>("/learning/sessions", {
            method: "POST",
            body: JSON.stringify(startBody),
          });
        } catch (startErr) {
          if (isDeviceRegistrationError(startErr)) {
            await ensureStudentDeviceBound();
            data = await apiRequest<SessionPayload>("/learning/sessions", {
              method: "POST",
              body: JSON.stringify(startBody),
            });
          } else {
            throw startErr;
          }
        }
        setSession(data);
        startedAt.current = Date.now();
      } catch (err) {
        if (err instanceof ApiError && err.status === 402) {
          router.replace("/subscription");
          return;
        }
        setError(err instanceof ApiError ? err.message : "Could not start Matching");
      } finally {
        setLoading(false);
      }
    })();
  }, [params.categoryId, params.childId, params.mix, params.surprise, router]);

  const complete = useCallback(async () => {
    if (!session) return;
    setSaving(true);
    try {
      const data = await apiRequest<ResultsPayload>(
        `/learning/sessions/${session.sessionId}/complete`,
        {
          method: "POST",
          body: JSON.stringify({
            durationSec: Math.round((Date.now() - startedAt.current) / 1000),
          }),
        }
      );
      setResults(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not save results");
    } finally {
      setSaving(false);
    }
  }, [session]);

  async function onTile(tile: Tile) {
    const decision = resolveTileTap({
      saving,
      hasResults: Boolean(results),
      matched,
      selected,
      tile: { id: tile.id, kind: tile.kind, wordId: tile.wordId },
    });
    if (decision.type === "ignore") return;
    setFeedback(null);

    if (decision.type === "select") {
      setSelected(tile);
      if (tile.kind === "word") void speakWord(tile.label);
      return;
    }

    if (decision.type === "deselect") {
      setSelected(null);
      return;
    }

    if (decision.type === "switch") {
      setSelected(tile);
      if (tile.kind === "word") void speakWord(tile.label);
      return;
    }

    // evaluate
    const ok = decision.ok;
    const wordId = decision.wordId;
    const word = words.find((w) => w.id === wordId);

    if (ok) {
      if (locked.current.has(wordId)) {
        setMatched((m) => new Set(m).add(wordId));
        setSelected(null);
        return;
      }
      locked.current.add(wordId);
      try {
        setSaving(true);
        const res = await apiRequest<{ pointsAwarded: number; duplicate?: boolean }>(
          `/learning/sessions/${session!.sessionId}/attempts`,
          {
            method: "POST",
            body: JSON.stringify({
              wordId,
              round: "MATCHING",
              isCorrect: true,
              answerGiven: `${selected.kind}+${tile.kind}`,
              pointsAwarded: 8,
            }),
          }
        );
        if (!res.duplicate) setScore((s) => s + res.pointsAwarded);
        setMatched((m) => new Set(m).add(wordId));
        setFeedback(`Nice! ${word?.text ?? ""} matched.`);
        if (word) void speakWord(word.text);
        const progress = progressAfterCorrectMatch(matched.size, words.length);
        if (progress.complete) {
          await complete();
        }
      } catch (err) {
        locked.current.delete(wordId);
        setError(err instanceof ApiError ? err.message : "Save failed");
      } finally {
        setSaving(false);
        setSelected(null);
      }
    } else {
      try {
        setSaving(true);
        await apiRequest(`/learning/sessions/${session!.sessionId}/attempts`, {
          method: "POST",
          body: JSON.stringify({
            wordId: selected.wordId,
            round: "MATCHING",
            isCorrect: false,
            answerGiven: tile.wordId,
            pointsAwarded: 0,
          }),
        });
      } catch {
        /* keep UX moving; incorrect already shown */
      } finally {
        setSaving(false);
      }
      setFeedback("Not a match — try again.");
      setSelected(null);
    }
  }

  return (
    <AuthGate roles={ROLE_SETS.kidsLearning}>
      <SkyBackground>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <KidsHeader
          left={
            <View style={{ flexDirection: "row", gap: 8 }}>
              <IconButton emoji="←" label="Back" onPress={() => router.back()} />
              <IconButton
                emoji="🏠"
                label="Home"
                onPress={() => router.push("/home")}
              />
            </View>
          }
          title={params.title ?? session?.category.label ?? "Matching"}
          right={
            <View style={styles.scorePill}>
              <Text style={styles.scoreText}>⭐ {score}</Text>
            </View>
          }
        />
        <ErrorText>{error}</ErrorText>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.muted}>Starting Matching…</Text>
          </View>
        ) : null}

        {results ? (
          <ScrollView contentContainerStyle={styles.content}>
            <Card color={colors.primary} style={styles.results}>
              <Image source={art.trophy} style={styles.resultsArt} resizeMode="contain" />
              <Text style={styles.resultsTitle}>Matching done, {results.childName}!</Text>
              <Text style={styles.resultsSub}>
                {results.correctAnswers}/{results.questionsAttempted} correct ·{" "}
                {results.points} pts · {results.accuracy}%
              </Text>
              <CertificateEarned certificates={results.newCertificates} />
              <ChallengePointsEarned challenge={results.challenge} />
              <SoftButton label="Back to Games" onPress={() => (isPreviewChild(params.childId) ? router.back() : router.replace("/(tabs)/games"))} />
              <SoftButton label="Home" onPress={() => router.replace("/home")} />
            </Card>
          </ScrollView>
        ) : null}

        {!loading && session && !results ? (
          <ScrollView contentContainerStyle={styles.content}>
            <View style={[styles.helpCard, shadow.soft]}>
              <Image source={art.match} style={styles.helpArt} resizeMode="contain" />
              <Text style={styles.help}>Tap a word, then tap its matching picture!</Text>
            </View>
            <View style={styles.progressRow}>
              <View style={{ flex: 1 }}>
                <ProgressBar value={matched.size} max={Math.max(words.length, 1)} color={colors.green} />
              </View>
              <Text style={styles.progressText}>
                {matched.size}/{words.length}
              </Text>
            </View>
            {feedback ? (
              <Text style={[styles.feedback, feedback.startsWith("Nice") ? styles.feedbackOk : styles.feedbackTry]}>
                {feedback.startsWith("Nice") ? "🎉 " : "💪 "}
                {feedback}
              </Text>
            ) : null}
            <View style={styles.board}>
              {tiles.left.map((leftTile, index) => {
                const rightTile = tiles.right[index];
                if (!rightTile) return null;
                return (
                  <View
                    key={`row-${leftTile.id}-${rightTile.id}`}
                    style={[styles.row, { gap: metrics.colGap, minHeight: metrics.rowHeight }]}
                  >
                    <Pressable
                      disabled={matched.has(leftTile.wordId)}
                      onPress={() => void onTile(leftTile)}
                      accessibilityRole="button"
                      accessibilityLabel={leftTile.label}
                      style={[
                        styles.tile,
                        { height: metrics.rowHeight, flex: 1 },
                        selected?.id === leftTile.id && styles.tileOn,
                        matched.has(leftTile.wordId) && styles.tileDone,
                      ]}
                    >
                      <Text style={styles.tileWord} numberOfLines={2}>
                        {leftTile.label}
                      </Text>
                      {matched.has(leftTile.wordId) ? (
                        <Text style={styles.tick}>✓</Text>
                      ) : null}
                    </Pressable>
                    <Pressable
                      disabled={matched.has(rightTile.wordId)}
                      onPress={() => void onTile(rightTile)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        rightTile.kind === "emoji"
                          ? rightTile.letter || "Picture to match"
                          : rightTile.label
                      }
                      style={[
                        styles.tile,
                        styles.emojiTile,
                        { height: metrics.rowHeight, flex: 1 },
                        selected?.id === rightTile.id && styles.tileOn,
                        matched.has(rightTile.wordId) && styles.tileDone,
                      ]}
                    >
                      {rightTile.kind === "emoji" ? (
                        <VocabVisual
                          imageUrl={
                            rightTile.visualKind === "image" ? rightTile.imageUrl : null
                          }
                          emoji={rightTile.label}
                          letter={rightTile.letter}
                          wordId={rightTile.wordId}
                          size={metrics.visualSize}
                          // Crop flashcard PNGs that print the answer word on the lower band.
                          // Skipped automatically when Batch D1 text-free pilot art is active.
                          hideAnswerBand
                          accessibilityLabel={rightTile.letter || "Picture to match"}
                        />
                      ) : (
                        <Text style={styles.tileEmoji}>{rightTile.label}</Text>
                      )}
                      {matched.has(rightTile.wordId) ? (
                        <Text style={styles.tick}>✓</Text>
                      ) : null}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : null}
      </SafeAreaView>
      </SkyBackground>
    </AuthGate>
  );
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const styles = StyleSheet.create({
  safe: { flex: 1, paddingHorizontal: 4, width: "100%", maxWidth: 720, alignSelf: "center" },
  content: { padding: 14, gap: 12, paddingBottom: 40 },
  center: { padding: 40, alignItems: "center", gap: 10 },
  muted: { color: colors.textMuted, fontWeight: "600", textAlign: "center" },
  helpCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    padding: 10,
  },
  helpArt: { width: 52, height: 52 },
  help: { flex: 1, color: colors.text, fontWeight: "900", fontSize: 16, lineHeight: 22 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  progressText: { fontWeight: "900", color: colors.text, fontSize: 14 },
  feedback: { fontWeight: "900", textAlign: "center", fontSize: 16, borderRadius: radii.md, padding: 8 },
  feedbackOk: { color: "#15803D", backgroundColor: colors.greenSoft },
  feedbackTry: { color: "#C2410C", backgroundColor: colors.orangeSoft },
  board: { gap: 10, width: "100%" },
  row: {
    flexDirection: "row",
    alignItems: "stretch",
    width: "100%",
  },
  tile: {
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 3,
    borderColor: "#fff",
    overflow: "hidden",
    ...shadow.soft,
  },
  // Picture column keeps cream fill; height comes from shared row metrics.
  emojiTile: {
    backgroundColor: colors.cream,
  },
  tileOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  tileDone: { opacity: 0.6, borderColor: colors.green, backgroundColor: colors.greenSoft },
  tileWord: {
    fontWeight: "900",
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    textAlign: "center",
    paddingHorizontal: 4,
  },
  tileEmoji: { fontSize: 40 },
  tick: {
    position: "absolute",
    top: 4,
    right: 8,
    color: colors.green,
    fontWeight: "900",
    fontSize: 16,
  },
  resultsArt: { width: 140, height: 140 },
  resultsTitle: { color: "#fff", fontSize: 24, fontWeight: "900", textAlign: "center" },
  resultsSub: { color: "#F3EEFF", fontWeight: "800", textAlign: "center", fontSize: 15 },
  scorePill: {
    backgroundColor: "#fff",
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  scoreText: { fontWeight: "800", color: colors.primaryDark },
  results: { alignItems: "center", gap: 10, paddingVertical: 24 },
});
