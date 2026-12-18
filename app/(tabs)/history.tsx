import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  KeeplyCard,
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyScreen,
} from "../../src/components";
import {
  formatDateKey,
  listGlobalHistory,
  type ConsumptionEvent,
} from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, radii, spacing, typography } from "../../src/theme";

export default function HistoryScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [events, setEvents] = useState<ConsumptionEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEvents((await listGlobalHistory(db, 1, 500)).items);
    } finally {
      setLoading(false);
    }
  }, [db]);
  useEffect(() => {
    void load();
  }, [load]);

  const days = useMemo(
    () => new Set(events.map((event) => event.consumedOn)),
    [events],
  );
  const completed = useMemo(
    () => new Set(events.map((event) => event.libraryItemId)).size,
    [events],
  );
  const streak = useMemo(() => {
    let count = 0;
    const cursor = new Date();
    while (days.has(cursor.toISOString().slice(0, 10))) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [days]);
  const calendar = Array.from({ length: 84 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - 83 + index);
    const key = date.toISOString().slice(0, 10);
    return { key, active: days.has(key) };
  });

  return (
    <KeeplyScreen>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("history.title")}
        </Text>
        <KeeplyChoice
          label={String(new Date().getFullYear())}
          onPress={() => undefined}
          selected
          value="year"
        />
      </View>
      <KeeplyChoiceRow>
        {["all", "movie", "series", "book", "game"].map((value) => (
          <KeeplyChoice
            key={value}
            label={
              value === "all"
                ? "All"
                : value[0].toUpperCase() + value.slice(1) + "s"
            }
            onPress={() => undefined}
            selected={value === "all"}
            value={value}
          />
        ))}
      </KeeplyChoiceRow>
      <KeeplyCard>
        <Text style={styles.months}>Last 12 weeks</Text>
        <View style={styles.calendar}>
          {calendar.map((day) => (
            <View
              key={day.key}
              style={[styles.day, day.active && styles.activeDay]}
            />
          ))}
        </View>
        <View style={styles.legend}>
          <Text style={styles.caption}>Less</Text>
          <View style={[styles.day, styles.legendDay]} />
          <View style={[styles.day, styles.activeDay]} />
          <Text style={styles.caption}>More</Text>
        </View>
      </KeeplyCard>
      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: colors.yellowSoft }]}>
          <Text style={styles.statNumber}>{completed}</Text>
          <Text style={styles.statLabel}>titles</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.blueSoft }]}>
          <Text style={styles.statNumber}>{events.length}</Text>
          <Text style={styles.statLabel}>this period</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.greenSoft }]}>
          <Text style={styles.statNumber}>{streak}</Text>
          <Text style={styles.statLabel}>day streak</Text>
        </View>
      </View>
      <Text style={styles.section}>{t("history.timeline")}</Text>
      {loading ? <Text style={styles.body}>{t("common.loading")}</Text> : null}
      {events.map((event) => (
        <Pressable
          key={event.id}
          onPress={() => router.push(`/item/${event.libraryItemId}`)}
        >
          <KeeplyCard>
            <View style={styles.eventRow}>
              <View style={styles.eventIcon}>
                <Text>▣</Text>
              </View>
              <View style={styles.eventCopy}>
                <Text style={styles.date}>
                  {formatDateKey(event.consumedOn)}
                </Text>
                <Text style={styles.eventTitle}>{event.title}</Text>
                {event.rating ? (
                  <Text style={styles.rating}>★ {event.rating}</Text>
                ) : null}
              </View>
              <Text style={styles.chevron}>›</Text>
            </View>
          </KeeplyCard>
        </Pressable>
      ))}
      {!loading && !events.length ? (
        <Text style={styles.body}>{t("history.emptyDescription")}</Text>
      ) : null}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { ...typography.display, color: colors.ink },
  months: { ...typography.label, color: colors.ink, marginBottom: spacing.md },
  calendar: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  day: { width: 13, height: 13, borderRadius: 3, backgroundColor: "#E5E9DF" },
  activeDay: { backgroundColor: "#52B993" },
  legendDay: { backgroundColor: colors.greenSoft },
  legend: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  caption: { ...typography.caption, color: colors.muted },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, borderRadius: radii.md, padding: spacing.md },
  statNumber: {
    ...typography.display,
    color: colors.ink,
    fontSize: 26,
    lineHeight: 30,
  },
  statLabel: { ...typography.caption, color: colors.ink },
  section: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  eventRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  eventIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  eventCopy: { flex: 1, gap: 2 },
  date: { ...typography.caption, color: colors.muted },
  eventTitle: { ...typography.label, color: colors.ink },
  rating: { ...typography.caption, color: colors.accent },
  chevron: { fontSize: 28, color: colors.ink },
});
