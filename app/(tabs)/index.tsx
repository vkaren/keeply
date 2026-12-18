import { useCallback, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyField,
  KeeplyScreen,
  KeeplyStamp,
} from "../../src/components";
import {
  listLibraryItems,
  MEDIA_TYPES,
  ITEM_STATUSES,
  type ItemStatus,
  type LibraryItem,
  type MediaType,
} from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, radii, spacing, typography } from "../../src/theme";

export default function LibraryScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [query, setQuery] = useState("");
  const [types, setTypes] = useState<MediaType[]>([]);
  const [statuses, setStatuses] = useState<ItemStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      listLibraryItems(db, {
        filters: { query, types, statuses },
        sort: "added_at",
        pageSize: 1000,
      })
        .then((result) => active && setItems(result.items))
        .catch(() => active && setItems([]))
        .finally(() => active && setLoading(false));
      return () => {
        active = false;
      };
    }, [db, query, statuses, types]),
  );

  const typeLabel = (type: MediaType) =>
    t(
      `item.${type === "book" ? "books" : type === "movie" ? "movies" : type === "series" ? "shows" : type === "game" ? "games" : "anime"}` as never,
    );
  const statusLabel = (status: ItemStatus) =>
    t(`status.${status === "in_progress" ? "inProgress" : status}` as never);

  return (
    <KeeplyScreen scroll={false}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>✦</Text>
          </View>
          <Text style={styles.brand}>
            {t("common.appName")}
            <Text style={styles.brandDot}>.</Text>
          </Text>
        </View>
        <Text style={styles.count}>
          {items.length} {t("beta.titles")}
        </Text>
        <Text accessibilityRole="header" style={styles.title}>
          {t("library.title")}
        </Text>
      </View>
      <KeeplyField
        accessibilityLabel={t("library.searchPlaceholder")}
        label={t("filters.search")}
        onChangeText={setQuery}
        placeholder={t("library.searchPlaceholder")}
        value={query}
      />
      <KeeplyChoiceRow>
        <KeeplyChoice
          label={t("library.all")}
          onPress={() => setTypes([])}
          selected={!types.length}
          value="all"
        />
        {MEDIA_TYPES.slice(0, 4).map((type) => (
          <KeeplyChoice
            key={type}
            label={typeLabel(type)}
            onPress={() => setTypes([type])}
            selected={types.includes(type)}
            value={type}
          />
        ))}
      </KeeplyChoiceRow>
      <View style={styles.statusRow}>
        <Text style={styles.sectionLabel}>{t("filters.status")}</Text>
        <KeeplyChoiceRow>
          <KeeplyChoice
            label={t("library.all")}
            onPress={() => setStatuses([])}
            selected={!statuses.length}
            value="all"
          />
          {ITEM_STATUSES.slice(0, 3).map((status) => (
            <KeeplyChoice
              key={status}
              label={statusLabel(status)}
              onPress={() => setStatuses([status])}
              selected={statuses.includes(status)}
              value={status}
            />
          ))}
        </KeeplyChoiceRow>
      </View>
      {loading ? <Text style={styles.body}>{t("library.loading")}</Text> : null}
      {!loading && !items.length ? (
        <Text style={styles.body}>
          {query ? t("library.noResults") : t("library.emptyDescription")}
        </Text>
      ) : null}
      <FlatList
        contentContainerStyle={styles.grid}
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={3}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/item/${item.id}`)}
            style={styles.tile}
          >
            <View style={styles.coverWrap}>
              {item.coverUrl ? (
                <Image source={{ uri: item.coverUrl }} style={styles.cover} />
              ) : (
                <View style={[styles.cover, coverStyle(item.type)]}>
                  <Text style={styles.coverTitle}>{item.title}</Text>
                  <Text style={styles.coverType}>{typeLabel(item.type)}</Text>
                </View>
              )}
              <KeeplyStamp
                compact
                count={item.consumptionCount}
                label={t("item.consumedCount", {
                  count: item.consumptionCount,
                })}
              />
            </View>
            <Text numberOfLines={1} style={styles.tileTitle}>
              {item.title}
            </Text>
            <View
              style={[
                styles.statusBadge,
                item.status === "completed" && styles.completedBadge,
              ]}
            >
              <Text style={styles.statusText}>{statusLabel(item.status)}</Text>
            </View>
            <Text style={styles.rating}>
              {item.rating ? `★ ${item.rating}` : "☆ —"}
            </Text>
          </Pressable>
        )}
        style={styles.flatList}
      />
    </KeeplyScreen>
  );
}

function coverStyle(type: MediaType) {
  const backgrounds: Record<MediaType, string> = {
    book: colors.ink,
    movie: "#BA4A2D",
    series: "#50796B",
    game: "#496A9C",
    anime: "#8C5870",
  };
  return {
    backgroundColor: backgrounds[type],
    justifyContent: "flex-end" as const,
  };
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  brandRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: colors.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMarkText: { color: colors.ink, fontSize: 18 },
  brand: {
    color: colors.ink,
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -1,
  },
  brandDot: { color: colors.accent },
  count: {
    position: "absolute",
    right: 0,
    bottom: 3,
    ...typography.caption,
    color: colors.ink,
  },
  title: { ...typography.display, color: colors.ink, marginTop: spacing.sm },
  sectionLabel: {
    ...typography.label,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  statusRow: { gap: spacing.xs },
  body: { ...typography.body, color: colors.muted },
  grid: { paddingBottom: spacing.xxl },
  flatList: { flex: 1 },
  tile: { flex: 1, maxWidth: "33.333%", padding: 5, marginBottom: spacing.md },
  coverWrap: {
    height: 150,
    borderRadius: radii.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.line,
  },
  cover: {
    width: "100%",
    height: "100%",
    borderRadius: radii.md,
    resizeMode: "cover",
  },
  coverTitle: {
    color: colors.surface,
    fontSize: 17,
    fontWeight: "900",
    padding: spacing.sm,
    marginTop: spacing.lg,
  },
  coverType: {
    color: colors.surface,
    fontSize: 10,
    fontWeight: "700",
    paddingHorizontal: spacing.sm,
    marginTop: "auto",
    marginBottom: spacing.sm,
  },
  tileTitle: { ...typography.label, color: colors.ink },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.blueSoft,
    marginTop: 4,
  },
  completedBadge: { backgroundColor: colors.greenSoft },
  statusText: { fontSize: 10, color: colors.ink, fontWeight: "700" },
  rating: { ...typography.caption, color: colors.accentStrong, marginTop: 3 },
});
