import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  KeeplyCard,
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyScreen,
} from "../../src/components";
import {
  formatDateKey,
  listHistoryEvents,
  MEDIA_TYPES,
  toDateKey,
  type ConsumptionEvent,
  type MediaType,
} from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, radii, spacing, typography } from "../../src/theme";

export default function HistoryScreen() {
  const { locale, t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [events, setEvents] = useState<ConsumptionEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState<number | null>(null);
  const [type, setType] = useState<MediaType | "all">("all");
  const [showYears, setShowYears] = useState(false);
  const [showMonths, setShowMonths] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setError(false);
      void listHistoryEvents(db)
        .then((items) => {
          if (active) {
            setEvents(items);
          }
        })
        .catch(() => {
          if (active) {
            setError(true);
            setEvents([]);
          }
        })
        .finally(() => {
          if (active) {
            setLoading(false);
          }
        });
      return () => {
        active = false;
      };
    }, [db]),
  );

  const years = useMemo(
    () =>
      Array.from(
        new Set([
          new Date().getFullYear(),
          year,
          ...events.map((event) => Number(event.consumedOn.slice(0, 4))),
        ]),
      ).sort((a, b) => b - a),
    [events, year],
  );
  const periodPrefix =
    month === null
      ? `${year}-`
      : `${year}-${String(month + 1).padStart(2, "0")}-`;
  const filtered = events.filter(
    (event) =>
      event.consumedOn.startsWith(periodPrefix) &&
      (type === "all" || event.type === type),
  );
  const counts = new Map<string, number>();
  for (const event of filtered) {
    counts.set(event.consumedOn, (counts.get(event.consumedOn) ?? 0) + 1);
  }
  const completed = new Set(filtered.map((event) => event.libraryItemId)).size;
  const cursor = new Date();
  let streak = 0;
  while (counts.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  const typeLabels = {
    all: t("library.all"),
    book: t("library.books"),
    movie: t("library.movies"),
    series: t("library.shows"),
    game: t("library.games"),
    anime: t("library.anime"),
  };
  const monthNames = new Intl.DateTimeFormat(locale, { month: "long" });
  const shortMonthNames = new Intl.DateTimeFormat(locale, { month: "short" });
  const monthLabel =
    month === null
      ? t("history.allMonths")
      : monthNames.format(new Date(year, month, 1));
  const calendarRows =
    month === null ? [months.slice(0, 6), months.slice(6)] : [[month]];

  return (
    <KeeplyScreen>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("history.title")}
        </Text>
        <KeeplyChoice
          label={`${year} ▾`}
          onPress={() => {
            setShowMonths(false);
            setShowYears((open) => !open);
          }}
          selected={showYears}
          value="year"
        />
      </View>
      {showYears ? (
        <KeeplyChoiceRow>
          {years.map((option) => (
            <KeeplyChoice
              key={option}
              label={String(option)}
              value={String(option)}
              selected={option === year}
              onPress={() => {
                setYear(option);
                setShowYears(false);
                setVisibleCount(20);
              }}
            />
          ))}
        </KeeplyChoiceRow>
      ) : null}
      <KeeplyChoiceRow>
        {(["all", ...MEDIA_TYPES] as const).map((value) => (
          <KeeplyChoice
            key={value}
            label={typeLabels[value]}
            onPress={() => {
              setType(value);
              setVisibleCount(20);
            }}
            selected={value === type}
            value={value}
          />
        ))}
      </KeeplyChoiceRow>
      <KeeplyCard>
        <View style={styles.monthControl}>
          <KeeplyChoice
            label={`${monthLabel} ▾`}
            onPress={() => {
              setShowYears(false);
              setShowMonths((open) => !open);
            }}
            selected={showMonths}
            value="month"
          />
        </View>
        {showMonths ? (
          <KeeplyChoiceRow>
            {[null, ...months].map((option) => (
              <KeeplyChoice
                key={String(option)}
                label={
                  option === null
                    ? t("history.allMonths")
                    : monthNames.format(new Date(year, option, 1))
                }
                onPress={() => {
                  setMonth(option);
                  setShowMonths(false);
                  setVisibleCount(20);
                }}
                selected={option === month}
                value={String(option)}
              />
            ))}
          </KeeplyChoiceRow>
        ) : null}
        {calendarRows.map((row) => (
          <View
            key={row[0]}
            style={[styles.calendar, month !== null && styles.singleMonth]}
          >
            {row.map((calendarMonth) => {
              const startDate = new Date(year, calendarMonth, 1);
              const offset = (startDate.getDay() + 6) % 7;
              const length = new Date(year, calendarMonth + 1, 0).getDate();
              const cellCount =
                month === null ? 42 : Math.ceil((offset + length) / 7) * 7;
              return (
                <View key={calendarMonth} style={styles.month}>
                  <Text style={styles.monthLabel}>
                    {shortMonthNames.format(startDate)}
                  </Text>
                  <View style={styles.days}>
                    {Array.from({ length: cellCount }, (_, cell) => {
                      const day = cell - offset + 1;
                      const date = toDateKey(
                        new Date(year, calendarMonth, day),
                      );
                      return (
                        <View key={cell} style={styles.dayCell}>
                          {day > 0 && day <= length ? (
                            <View
                              style={[
                                styles.day,
                                {
                                  backgroundColor:
                                    heatColors[
                                      Math.min(
                                        counts.get(date) ?? 0,
                                        heatColors.length - 1,
                                      )
                                    ],
                                },
                              ]}
                            />
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
        <View style={styles.legend}>
          <Text style={styles.caption}>{t("beta.less")}</Text>
          {heatColors.map((color) => (
            <View
              key={color}
              style={[styles.legendDay, { backgroundColor: color }]}
            />
          ))}
          <Text style={styles.caption}>{t("beta.more")}</Text>
        </View>
      </KeeplyCard>
      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: colors.yellowSoft }]}>
          <Text style={styles.statNumber}>{completed}</Text>
          <Text style={styles.statLabel}>{t("beta.titles")}</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.blueSoft }]}>
          <Text style={styles.statNumber}>{filtered.length}</Text>
          <Text style={styles.statLabel}>
            {month === null ? year : monthLabel}
          </Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.greenSoft }]}>
          <Text style={styles.statNumber}>{streak}</Text>
          <Text style={styles.statLabel}>{t("beta.dayStreak")}</Text>
        </View>
      </View>
      <Text style={styles.section}>{t("history.timeline")}</Text>
      {loading ? <Text style={styles.body}>{t("common.loading")}</Text> : null}
      {error ? <Text style={styles.body}>{t("history.error")}</Text> : null}
      {filtered.slice(0, visibleCount).map((event) => (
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
                  {formatDateKey(event.consumedOn, locale)}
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
      {filtered.length > visibleCount ? (
        <KeeplyChoice
          label={t("history.loadMore")}
          value="more"
          selected={false}
          onPress={() => setVisibleCount((count) => count + 20)}
        />
      ) : null}
      {!loading && !error && !filtered.length ? (
        <Text style={styles.body}>
          {t(events.length ? "history.noResults" : "history.emptyDescription")}
        </Text>
      ) : null}
    </KeeplyScreen>
  );
}

const months = Array.from({ length: 12 }, (_, index) => index);

const heatColors = [
  "#E5E9DF",
  colors.greenSoft,
  "#52B993",
  "#258365",
  colors.accent,
];

const styles = StyleSheet.create({
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { ...typography.display, color: colors.ink, flex: 1 },
  calendar: { flexDirection: "row", gap: spacing.xs },
  monthControl: { alignSelf: "flex-start" },
  singleMonth: { maxWidth: 220, width: "100%", alignSelf: "center" },
  month: { flex: 1, gap: spacing.xs },
  monthLabel: { fontSize: 11, color: colors.ink, textAlign: "center" },
  days: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: { width: "14.28%", aspectRatio: 1, padding: 0.5 },
  day: { flex: 1, borderRadius: 1 },
  legendDay: { width: 12, height: 12, borderRadius: 2 },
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
  rating: { ...typography.caption, color: colors.accentStrong },
  chevron: { fontSize: 28, color: colors.ink },
});
