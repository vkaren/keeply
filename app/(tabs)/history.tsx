import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import { KeeplyCard, KeeplyScreen } from "../../src/components";
import {
  formatDateKey,
  listGlobalHistory,
  type ConsumptionEvent,
} from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function HistoryScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [events, setEvents] = useState<ConsumptionEvent[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadPage = useCallback(
    async (nextPage: number) => {
      setLoading(true);
      try {
        const result = await listGlobalHistory(db, nextPage, 20);
        setEvents((current) =>
          nextPage === 1 ? result.items : [...current, ...result.items],
        );
        setPage(nextPage);
        setHasMore(result.hasMore);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [db],
  );

  useEffect(() => {
    void loadPage(1);
  }, [loadPage]);

  return (
    <KeeplyScreen scroll={false}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("history.title")}
      </Text>
      {error ? <Text style={styles.error}>{t("history.error")}</Text> : null}
      {!loading && !error && events.length === 0 ? (
        <KeeplyCard>
          <Text style={styles.cardTitle}>{t("history.emptyTitle")}</Text>
          <Text style={styles.body}>{t("history.emptyDescription")}</Text>
        </KeeplyCard>
      ) : null}
      <FlatList
        contentContainerStyle={styles.list}
        data={events}
        keyExtractor={(event) => event.id}
        ListFooterComponent={
          hasMore ? (
            <Text style={styles.loading}>{t("history.loadMore")}</Text>
          ) : undefined
        }
        onEndReached={() => {
          if (hasMore && !loading) void loadPage(page + 1);
        }}
        onEndReachedThreshold={0.5}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/item/${item.libraryItemId}`)}>
            <KeeplyCard>
              <Text style={styles.eyebrow}>{item.type}</Text>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.date}>{formatDateKey(item.consumedOn)}</Text>
              {item.comment ? (
                <Text style={styles.body}>{item.comment}</Text>
              ) : null}
              {item.rating !== null ? (
                <Text style={styles.rating}>{item.rating} ★</Text>
              ) : null}
            </KeeplyCard>
          </Pressable>
        )}
        style={styles.flatList}
      />
      {loading ? (
        <Text style={styles.loading}>{t("common.loading")}</Text>
      ) : null}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  eyebrow: { ...typography.label, color: colors.accent },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  date: { ...typography.caption, color: colors.ink },
  rating: { ...typography.label, color: colors.accent },
  error: { ...typography.body, color: colors.danger },
  loading: {
    ...typography.caption,
    color: colors.muted,
    textAlign: "center",
    padding: spacing.md,
  },
  flatList: { flex: 1 },
  list: { gap: spacing.md, paddingBottom: spacing.xxl },
});
