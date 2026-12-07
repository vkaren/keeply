import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyField,
  KeeplyScreen,
  KeeplyStamp,
} from "../../src/components";
import {
  elapsedFrom,
  listLibraryItems,
  ITEM_STATUSES,
  MEDIA_TYPES,
  type ItemStatus,
  type LibraryItem,
  type LibrarySort,
  type MediaType,
} from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function LibraryScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [query, setQuery] = useState("");
  const [types, setTypes] = useState<MediaType[]>([]);
  const [statuses, setStatuses] = useState<ItemStatus[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number | undefined>();
  const [sort, setSort] = useState<LibrarySort>("added_at");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listLibraryItems(db, {
      filters: { query, types, statuses, tags: selectedTags, minRating },
      sort,
      pageSize: 1000,
    })
      .then((result) => {
        if (active) {
          setItems(result.items);
          setError(false);
        }
      })
      .catch(() => active && setError(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [db, minRating, query, selectedTags, sort, statuses, types]);

  const availableTags = useMemo(
    () => Array.from(new Set(items.flatMap((item) => item.tags))).sort(),
    [items],
  );

  const typeLabel = (type: MediaType) =>
    t(
      `item.${type === "book" ? "books" : type === "movie" ? "movies" : type === "series" ? "shows" : type === "game" ? "games" : "anime"}` as never,
    );

  const toggleType = (value: MediaType) => {
    setTypes((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  return (
    <KeeplyScreen scroll={false}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>{t("common.appName")}</Text>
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

      <Text style={styles.sectionLabel}>{t("filters.type")}</Text>
      <KeeplyChoiceRow>
        {MEDIA_TYPES.map((type) => (
          <KeeplyChoice
            key={type}
            label={typeLabel(type)}
            onPress={toggleType}
            selected={types.includes(type)}
            value={type}
          />
        ))}
      </KeeplyChoiceRow>

      <Text style={styles.sectionLabel}>{t("filters.status")}</Text>
      <KeeplyChoiceRow>
        {ITEM_STATUSES.map((status) => (
          <KeeplyChoice
            key={status}
            label={statusOptionLabel(status, t)}
            onPress={(value) =>
              setStatuses((current) =>
                current.includes(value)
                  ? current.filter((item) => item !== value)
                  : [...current, value],
              )
            }
            selected={statuses.includes(status)}
            value={status}
          />
        ))}
      </KeeplyChoiceRow>

      <Text style={styles.sectionLabel}>{t("filters.rating")}</Text>
      <KeeplyChoiceRow>
        {[0, 3, 4, 5].map((rating) => (
          <KeeplyChoice
            key={rating}
            label={rating === 0 ? t("library.all") : `${rating}+`}
            onPress={(value) => setMinRating(Number(value) || undefined)}
            selected={(minRating ?? 0) === rating}
            value={String(rating)}
          />
        ))}
      </KeeplyChoiceRow>

      {availableTags.length ? (
        <>
          <Text style={styles.sectionLabel}>{t("filters.tags")}</Text>
          <KeeplyChoiceRow>
            {availableTags.map((tag) => (
              <KeeplyChoice
                key={tag}
                label={tag}
                onPress={(value) =>
                  setSelectedTags((current) =>
                    current.includes(value)
                      ? current.filter((item) => item !== value)
                      : [...current, value],
                  )
                }
                selected={selectedTags.includes(tag)}
                value={tag}
              />
            ))}
          </KeeplyChoiceRow>
        </>
      ) : null}

      <Text style={styles.sectionLabel}>{t("library.sortBy")}</Text>
      <KeeplyChoiceRow>
        {(
          [
            "added_at",
            "title",
            "activity",
            "rating",
            "consumption_count",
          ] as LibrarySort[]
        ).map((value) => (
          <KeeplyChoice
            key={value}
            label={sortLabel(value, t)}
            onPress={setSort}
            selected={sort === value}
            value={value}
          />
        ))}
      </KeeplyChoiceRow>

      <View style={styles.actions}>
        <KeeplyButton onPress={() => router.push("/item/form")}>
          {t("library.addItem")}
        </KeeplyButton>
        <Pressable
          onPress={() => {
            setTypes([]);
            setStatuses([]);
            setSelectedTags([]);
            setMinRating(undefined);
            setQuery("");
          }}
        >
          <Text style={styles.clear}>{t("filters.clearAll")}</Text>
        </Pressable>
      </View>

      {loading ? <Text style={styles.body}>{t("library.loading")}</Text> : null}
      {error ? <Text style={styles.error}>{t("library.error")}</Text> : null}

      {!loading && !error && items.length === 0 ? (
        <KeeplyCard>
          <Text style={styles.cardTitle}>
            {query || types.length
              ? t("library.noResults")
              : t("library.emptyTitle")}
          </Text>
          <Text style={styles.body}>{t("library.emptyDescription")}</Text>
        </KeeplyCard>
      ) : null}

      <FlatList
        contentContainerStyle={styles.list}
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/item/${item.id}`)}>
            <KeeplyCard>
              <View style={styles.itemHeader}>
                <View style={styles.itemCopy}>
                  <Text style={styles.eyebrow}>{typeLabel(item.type)}</Text>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.body}>{statusLabel(item.status, t)}</Text>
                </View>
                <KeeplyStamp
                  count={item.consumptionCount}
                  label={
                    item.consumptionCount === 1
                      ? t("item.oneConsumption")
                      : t("item.consumedCount", {
                          count: item.consumptionCount,
                        })
                  }
                />
              </View>

              {item.lastConsumedOn ? (
                <Text style={styles.caption}>
                  {t("item.lastConsumed")}: {elapsedFrom(item.lastConsumedOn)}
                </Text>
              ) : null}

              {item.tags.length ? (
                <Text style={styles.caption}>{item.tags.join(" · ")}</Text>
              ) : null}
            </KeeplyCard>
          </Pressable>
        )}
        style={styles.flatList}
      />
    </KeeplyScreen>
  );
}

function sortLabel(
  sort: LibrarySort,
  t: ReturnType<typeof useTranslation>["t"],
) {
  const labels: Record<LibrarySort, string> = {
    added_at: t("library.recentlyAdded"),
    title: t("library.alphabetical"),
    activity: t("library.recentlyConsumed"),
    rating: t("filters.rating"),
    consumption_count: t("library.mostConsumed"),
  };
  return labels[sort];
}

function statusLabel(
  status: ItemStatus,
  t: ReturnType<typeof useTranslation>["t"],
) {
  return `${t("item.status")}: ${statusOptionLabel(status, t)}`;
}

function statusOptionLabel(
  status: ItemStatus,
  t: ReturnType<typeof useTranslation>["t"],
) {
  const labels: Record<ItemStatus, string> = {
    planned: t("status.planned"),
    in_progress: t("status.inProgress"),
    completed: t("status.completed"),
    paused: t("status.paused"),
    dropped: t("status.dropped"),
  };
  return labels[status];
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  eyebrow: { ...typography.label, color: colors.accent },
  title: { ...typography.display, color: colors.ink },
  sectionLabel: { ...typography.label, color: colors.ink },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  caption: { ...typography.caption, color: colors.muted },
  error: { ...typography.body, color: colors.danger },
  actions: { gap: spacing.md },
  clear: { ...typography.label, color: colors.ink, textAlign: "center" },
  list: { gap: spacing.md, paddingBottom: spacing.xxl },
  flatList: { flex: 1 },
  itemHeader: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  itemCopy: { flex: 1, gap: spacing.xs },
});
