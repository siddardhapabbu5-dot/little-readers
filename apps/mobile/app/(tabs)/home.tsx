import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ErrorText, SoftButton } from "../../components/ui";
import {
  CategoryTile,
  ContinueCard,
  DailyGoalCard,
  FeatureTile,
  IconButton,
  KidsButton,
  KidsHeader,
  RecommendCard,
  SectionRow,
  SkyBackground,
  StatPill,
  WelcomeHero,
} from "../../components/kids";
import { ACTIVITY_ART, art, categoryTheme } from "../../components/illustrations";
import { apiRequest, ApiError } from "../../services/api";
import { canOpenChallengeWorld } from "../../services/challenge-world-visibility";
import { gradeTheme } from "../../services/grade-theme";
import { contentMaxWidth } from "../../services/layout";
import { openLearningActivity, resolveChildLevel } from "../../services/learning-nav";
import { resolveStudentLevelKey } from "../../services/student-level-resolve";
import { isOn, startActivity, useActivities } from "../../services/activities";
import type { ChallengeOverview } from "../../services/challenges";
import { displayEmoji } from "../../services/emoji";
import { getActiveChild, getUser, saveActiveChild } from "../../services/secure";
import { colors } from "../../theme";

type AuthUser = { id: string; name: string; email: string; role: string };
type ChildRow = {
  id: string;
  displayName: string;
  birthYear: number;
  birthDate?: string | null;
  level: string;
  levelId?: string | null;
  hasLearningSeat?: boolean;
  learnWiseGrade?: { levelCode: string; gradeLabel: string } | null;
};
type GradeAccess = {
  entitled: boolean;
  gradeLabel: string;
  reason: string | null;
  levelCode?: string | null;
};
type Category = {
  id: string;
  label: string;
  emoji: string;
  wordCount: number;
  unlocked: boolean;
  progress: { wordsLearned: number; stars: number; completed: boolean } | null;
};
type Group = { id: string; code: string; label: string; categories: Category[] };
type ProgressPayload = {
  summary?: {
    wordsLearned?: number;
    wordsCorrect?: number;
    stars?: number;
    points?: number;
    categoriesCompleted?: number;
    daily?: {
      wordsLearnedToday: number;
      target: number;
      date: string;
      timezone: string;
      completed: boolean;
    };
  };
};
type DailyStatus = { completedToday: boolean; totalCompleted: number };

function levelLabel(code?: string) {
  if (!code) return null;
  return code.replace(/^LEVEL_/i, "Level ");
}

export default function HomeTab() {
  const router = useRouter();
  const { activities } = useActivities();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [child, setChild] = useState<ChildRow | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [progress, setProgress] = useState<ProgressPayload | null>(null);
  const [daily, setDaily] = useState<DailyStatus | null>(null);
  const [week, setWeek] = useState<ChallengeOverview | null>(null);
  const [access, setAccess] = useState<GradeAccess | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        setLoading(true);
        try {
          const u = await getUser<AuthUser>();
          setUser(u);
          if (!u) {
            setLoading(false);
            return;
          }

          let active = await getActiveChild<ChildRow>();
          // /children is Parent/User-only — Student JWT 401 would clear the session.
          if (u.role === "PARENT") {
            const kids = await apiRequest<ChildRow[]>("/children");
            const match = active
              ? kids.find((k) => k.id === active!.id) ?? kids[0]
              : kids[0];
            active = match ?? null;
            if (active) await saveActiveChild(active);
          }
          setChild(active);

          const catalog = active
            ? await apiRequest<
                {
                  id?: string;
                  code: string;
                  label?: string | null;
                  sortOrder?: number;
                  wordCount?: number;
                }[]
              >("/learning/levels")
            : [];
          const levelKey = active
            ? resolveStudentLevelKey(active, catalog, resolveChildLevel)
            : "";
          // Heal stale SecureStore LEVEL_1 when levelId maps to another grade.
          if (
            active &&
            levelKey &&
            (active.level !== levelKey || active.learnWiseGrade?.levelCode !== levelKey)
          ) {
            const meta = catalog.find((l) => l.code === levelKey);
            const healed = {
              ...active,
              level: levelKey,
              learnWiseGrade: {
                levelCode: levelKey,
                gradeLabel:
                  active.learnWiseGrade?.gradeLabel ||
                  meta?.label?.split(" – ")[0] ||
                  levelKey,
              },
            };
            active = healed;
            await saveActiveChild(healed);
            setChild(healed);
          }
          const curriculum =
            active && levelKey
              ? await apiRequest<{ groups: Group[]; access: GradeAccess | null }>(
                  `/learning/levels/${encodeURIComponent(levelKey)}/groups?childId=${encodeURIComponent(active.id)}`
                )
              : null;
          setAccess(curriculum?.access ?? null);
          if (active && curriculum && curriculum.access?.entitled !== false) {
            setGroups(curriculum.groups ?? []);
            // Student JWT may read own /learning/progress (daily + achievements).
            // Challenge World overview remains Parent-only.
            const q = encodeURIComponent(active.id);
            if (u.role === "STUDENT") {
              const [p, d] = await Promise.all([
                apiRequest<ProgressPayload>(`/learning/progress/${active.id}`).catch(
                  () => null
                ),
                apiRequest<DailyStatus>(
                  `/learning/progress/${q}/daily-challenge`
                ).catch(() => null),
              ]);
              setProgress(p);
              setDaily(d);
              setWeek(null);
            } else {
              const [p, d, w] = await Promise.all([
                apiRequest<ProgressPayload>(`/learning/progress/${active.id}`),
                apiRequest<DailyStatus>(`/learning/progress/${q}/daily-challenge`).catch(() => null),
                apiRequest<ChallengeOverview>(`/challenges/overview?childId=${q}`).catch(() => null),
              ]);
              setProgress(p);
              setDaily(d);
              setWeek(w);
            }
          } else {
            setProgress(null);
            setGroups([]);
            setDaily(null);
            setWeek(null);
          }
          setError(null);
        } catch (err) {
          if (err instanceof ApiError && err.status === 429) {
            setError(null);
          } else {
            setError(err instanceof ApiError ? err.message : "Could not load home");
          }
        } finally {
          setLoading(false);
        }
      })();
    }, [])
  );

  const categories = useMemo(
    () => groups.flatMap((g) => g.categories.map((c) => ({ ...c, group: g.label }))),
    [groups]
  );
  const withWords = categories.filter((c) => c.wordCount > 0);

  const continueCat =
    withWords.find((c) => (c.progress?.wordsLearned ?? 0) > 0 && !c.progress?.completed) ??
    withWords.find((c) => c.unlocked) ??
    withWords[0];

  const learnedAny = categories.some((c) => (c.progress?.wordsLearned ?? 0) > 0);
  const completedAny = categories.some((c) => c.progress?.completed);
  const summary = progress?.summary;
  // Stars/words fallback from groups when overview is unavailable; daily uses overview.
  const fromCategories = {
    stars: categories.reduce((n, c) => n + (c.progress?.stars ?? 0), 0),
    words: categories.reduce((n, c) => n + (c.progress?.wordsLearned ?? 0), 0),
  };
  const dailyCompleted = summary?.daily?.wordsLearnedToday ?? 0;
  const dailyTarget = summary?.daily?.target ?? 5;
  const stars = summary?.stars ?? fromCategories.stars;
  const points = summary?.points ?? fromCategories.stars;
  const words = summary?.wordsCorrect ?? summary?.wordsLearned ?? fromCategories.words;
  const { width: windowWidth } = useWindowDimensions();
  const maxContent = contentMaxWidth(windowWidth);
  const theme = gradeTheme(access?.levelCode ?? child?.learnWiseGrade?.levelCode);
  const level = child
    ? (access?.gradeLabel ?? child.learnWiseGrade?.gradeLabel)?.split(" – ")[0] ??
      levelLabel(child.level) ??
      "Grade 1"
    : null;
  const blocked = Boolean(access && !access.entitled);
  const weekGoalsDone = week ? week.goals.filter((g) => g.done).length : 0;

  function openCategory(cat?: Category) {
    if (!cat || !child) {
      router.push("/(tabs)/learn");
      return;
    }
    router.push({
      pathname: "/category-play",
      params: { categoryId: cat.id, childId: child.id, title: cat.label, emoji: cat.emoji },
    });
  }

  function continueLearning() {
    if (!continueCat || !child) {
      router.push("/(tabs)/learn");
      return;
    }
    openLearningActivity(router, {
      activity: "LISTEN_SPELL",
      categoryId: continueCat.id,
      childId: child.id,
      title: continueCat.label,
    });
  }

  function openDaily() {
    if (!child) return;
    const opts = { categoryId: "", childId: child.id, title: "Daily Challenge", mix: "DAILY_CHALLENGE" as const };
    if (isOn(activities, "QUIZ_TIME")) openLearningActivity(router, { activity: "QUIZ", ...opts });
    else startActivity(router, activities, "SURPRISE", opts);
  }

  function openRevision() {
    if (!child) return;
    openLearningActivity(router, {
      activity: "REVISION",
      categoryId: "",
      childId: child.id,
      title: "Revision World",
      mix: "REVISION_WORLD",
    });
  }

  const ready = !loading && child && !blocked;
  const continuePct = continueCat
    ? Math.round(((continueCat.progress?.wordsLearned ?? 0) / Math.max(continueCat.wordCount, 1)) * 100)
    : 0;

  return (
    <SkyBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            maxContent ? { maxWidth: maxContent, alignSelf: "center", width: "100%" } : null,
          ]}
          showsVerticalScrollIndicator={false}
        >
          <KidsHeader
            left={<IconButton emoji="☰" label="Profile" onPress={() => router.push("/(tabs)/profile")} />}
            right={
              canOpenChallengeWorld(user?.role) ? (
                <IconButton
                  emoji="🏆"
                  label="Challenge World"
                  bg={colors.yellowSoft}
                  onPress={() => router.push("/challenge-world")}
                />
              ) : user?.role === "STUDENT" ? (
                // Students: trophy is a Rewards shortcut — never Challenge World
                // (Parent-only /challenges/* 401 must not bounce them to Login).
                <IconButton
                  emoji="🏆"
                  label="Rewards"
                  bg={colors.yellowSoft}
                  onPress={() => router.push("/(tabs)/rewards")}
                />
              ) : undefined
            }
          />

          <WelcomeHero
            name={child?.displayName ?? user?.name?.split(" ")[0] ?? "Champ"}
            message={
              child
                ? theme
                  ? `${level} · ${theme.bannerTitle}`
                  : `${level} · Let's learn something new!`
                : "Ready to learn something awesome today?"
            }
            character={theme?.bannerEmoji ?? "🧒"}
          />

          <ErrorText>{error}</ErrorText>

          {loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator color={colors.primary} size="large" />
              <Text style={styles.hint}>Loading your home…</Text>
            </View>
          ) : !child ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Add a student to start</Text>
              <Text style={styles.hint}>
                Create a student profile on the Parent screen, then come back here.
              </Text>
              <SoftButton label="Open Parent dashboard" onPress={() => router.push("/parent")} />
            </View>
          ) : blocked ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Ask a parent to unlock {level}</Text>
              <Text style={styles.hint}>
                {access?.reason ?? `${child.displayName} needs a ${level} subscription.`}
              </Text>
              <SoftButton label="Subscription" onPress={() => router.push("/subscription")} />
              {user?.role !== "STUDENT" ? (
                <SoftButton label="Parent dashboard" onPress={() => router.push("/parent")} />
              ) : null}
            </View>
          ) : null}

          {ready ? (
            <>
              <View style={styles.statsRow}>
                <StatPill emoji="⭐" value={stars} label="Stars" tint="#FFFBEA" />
                <StatPill emoji="💎" value={points} label="Points" tint="#F1EDFF" />
                <StatPill emoji="📖" value={words} label="Words" tint="#EAF8FF" />
              </View>

              <DailyGoalCard
                completed={dailyCompleted}
                target={dailyTarget}
                message={
                  dailyCompleted >= dailyTarget
                    ? "Amazing! Daily word goal complete."
                    : "Correct words today from any activity or game."
                }
              />

              {continueCat ? (
                <>
                  <SectionRow
                    title="Continue Learning"
                    action="All topics"
                    onAction={() => router.push("/(tabs)/learn")}
                  />
                  <ContinueCard
                    emoji={displayEmoji(continueCat.emoji)}
                    image={categoryTheme(continueCat.label).image}
                    tint={categoryTheme(continueCat.label).tint}
                    title={continueCat.label}
                    subtitle={`${continueCat.progress?.wordsLearned ?? 0}/${continueCat.wordCount} words learned`}
                    progressPct={continuePct}
                    onContinue={continueLearning}
                  />
                  <KidsButton label="▶  Continue Learning" onPress={continueLearning} />
                </>
              ) : (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyTitle}>Words are on the way</Text>
                  <Text style={styles.hint}>
                    Vocabulary appears here after Admin publishes it. Nothing is invented.
                  </Text>
                </View>
              )}

              <SectionRow title="Challenges & Rewards" />
              <View style={styles.featureGrid}>
                <FeatureTile
                  wide
                  title="Daily Challenge"
                  subtitle={
                    daily?.completedToday
                      ? "Done for today ✅ Play again for fun!"
                      : learnedAny
                        ? "A fresh mix of words you know. Earn bonus points!"
                        : "Learn a few words first to unlock it."
                  }
                  image={art.starGoal}
                  tint="#FFF3C4"
                  disabled={!learnedAny}
                  onPress={openDaily}
                />
                {canOpenChallengeWorld(user?.role) ? (
                  <FeatureTile
                    wide
                    title="Weekly Challenge"
                    subtitle={
                      week
                        ? `${week.weekPoints} points this week · ${weekGoalsDone}/${week.goals.length} goals done`
                        : "Weekly goals, badges and leaderboards."
                    }
                    image={art.trophy}
                    tint="#EDE7FF"
                    onPress={() => router.push("/challenge-world")}
                  />
                ) : null}
                <FeatureTile
                  title="My Rewards"
                  subtitle={`⭐ ${stars} stars`}
                  emoji="🎖️"
                  tint={colors.pinkSoft}
                  onPress={() => router.push("/(tabs)/rewards")}
                />
                <FeatureTile
                  title="Certificates"
                  subtitle="View & share"
                  image={art.certificate}
                  tint={colors.cream}
                  onPress={() => router.push("/(tabs)/rewards")}
                />
                {canOpenChallengeWorld(user?.role) ? (
                  <FeatureTile
                    title="Leaderboard"
                    subtitle={week?.globalRank ? `Rank #${week.globalRank.rank}` : "Weekly ranks"}
                    emoji="🥇"
                    tint={colors.skySoft}
                    onPress={() => router.push({ pathname: "/challenge-world", params: { tab: "global" } })}
                  />
                ) : null}
                <FeatureTile
                  wide
                  title="Revision World"
                  subtitle={
                    completedAny || learnedAny
                      ? "Practise the words you already learned."
                      : "Opens after you learn your first words."
                  }
                  image={art.revision}
                  tint={colors.greenSoft}
                  disabled={!completedAny && !learnedAny}
                  onPress={openRevision}
                />
              </View>

              {continueCat ? (
                <>
                  <SectionRow
                    title="Activities"
                    action="Games"
                    onAction={() => router.push("/(tabs)/games")}
                  />
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 12, paddingVertical: 4 }}
                  >
                    {activities
                      .filter((a) => a.enabled)
                      .map((a) => (
                        <RecommendCard
                          key={a.code}
                          emoji={a.emoji}
                          image={ACTIVITY_ART[a.code]?.image}
                          title={a.title}
                          tag={continueCat.label}
                          tint={ACTIVITY_ART[a.code]?.tint ?? colors.skySoft}
                          onPress={() =>
                            startActivity(router, activities, a.code, {
                              categoryId: continueCat.id,
                              childId: child!.id,
                              title: continueCat.label,
                            })
                          }
                        />
                      ))}
                  </ScrollView>
                </>
              ) : null}

              {withWords.length ? (
                <>
                  <SectionRow
                    title="Categories"
                    action="See all"
                    onAction={() => router.push("/(tabs)/learn")}
                  />
                  <View style={styles.tileGrid}>
                    {withWords.slice(0, 6).map((cat, i) => {
                      const theme = categoryTheme(cat.label, i);
                      return (
                        <CategoryTile
                          key={cat.id}
                          emoji={displayEmoji(cat.emoji)}
                          title={cat.label}
                          image={theme.image}
                          tint={theme.tint}
                          learned={cat.progress?.wordsLearned ?? 0}
                          total={cat.wordCount}
                          stars={cat.progress?.stars ?? 0}
                          locked={!cat.unlocked}
                          completed={cat.progress?.completed}
                          onPress={() => openCategory(cat)}
                        />
                      );
                    })}
                  </View>
                </>
              ) : null}
            </>
          ) : null}

          <View style={{ height: 8 }} />
        </ScrollView>
      </SafeAreaView>
    </SkyBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 16, paddingBottom: 28, width: "100%", maxWidth: 720, alignSelf: "center" },
  centerBox: { gap: 10, paddingVertical: 12, alignItems: "center" },
  emptyCard: { gap: 10, padding: 16, borderRadius: 24, backgroundColor: "#fff" },
  emptyTitle: { fontWeight: "900", fontSize: 18, color: colors.text },
  hint: { color: colors.textMuted, fontWeight: "600", lineHeight: 20 },
  statsRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  featureGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tileGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
});
