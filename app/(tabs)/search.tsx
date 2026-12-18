import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyField,
  KeeplyScreen,
} from "../../src/components";
import {
  hasPartialCatalogFailure,
  saveCatalogSelection,
  searchCatalog,
  type CatalogResult,
} from "../../src/catalog";
import { MEDIA_TYPES, type MediaType } from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

type CatalogType = MediaType | "all";

export default function SearchScreen() {
  const { locale, t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<CatalogType>("all");
  const [results, setResults] = useState<CatalogResult[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [partialFailure, setPartialFailure] = useState(false);
  const requestId = useRef(0);

  const selectedTypes =
    selectedType === "all" ? [...MEDIA_TYPES] : [selectedType];

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (trimmedQuery.length < 2) {
      setResults([]);
      setError("");
      setHasMore(false);
      return;
    }

    const timeout = setTimeout(() => {
      void loadResults(1, true);
    }, 350);

    return () => {
      clearTimeout(timeout);
    };
  }, [query, selectedType, locale]);

  async function loadResults(nextPage: number, reset: boolean) {
    const currentRequestId = requestId.current + 1;
    requestId.current = currentRequestId;
    if (reset) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    setError("");

    try {
      const response = await searchCatalog({
        query: query.trim(),
        types: selectedTypes,
        page: nextPage,
        pageSize: 20,
        language: locale === "es" ? "es-ES" : "en-US",
      });
      if (currentRequestId !== requestId.current) {
        return;
      }

      setResults((current) =>
        reset ? response.results : [...current, ...response.results],
      );
      setPage(response.page);
      setHasMore(response.hasMore);
      setPartialFailure(hasPartialCatalogFailure(response));
    } catch (searchError) {
      if (currentRequestId !== requestId.current) {
        return;
      }
      setError(
        searchError instanceof Error
          ? searchError.message
          : t("errors.generic"),
      );
    } finally {
      if (currentRequestId === requestId.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }

  async function openPreview(result: CatalogResult) {
    await saveCatalogSelection(result);
    router.push("/catalog/preview");
  }

  function typeLabel(type: CatalogType) {
    if (type === "all") {
      return t("library.all");
    }
    const keys: Record<MediaType, string> = {
      book: "item.books",
      movie: "item.movies",
      series: "item.shows",
      game: "item.games",
      anime: "item.anime",
    };
    return t(keys[type] as never);
  }

  function providerLabel(provider: CatalogResult["provider"]) {
    const labels: Record<CatalogResult["provider"], string> = {
      open_library: "Open Library",
      tmdb: "TMDB",
      rawg: "RAWG",
      jikan: "Jikan",
    };
    return labels[provider];
  }

  return (
    <KeeplyScreen scroll={false}>
      <Text accessibilityRole="header" style={styles.title}>
        {t("search.title")}
      </Text>
      <Text style={styles.description}>{t("search.description")}</Text>
      <KeeplyField
        accessibilityLabel={t("search.placeholder")}
        label={t("filters.search")}
        onChangeText={setQuery}
        placeholder={t("search.placeholder")}
        value={query}
      />
      <KeeplyChoiceRow>
        <KeeplyChoice
          label={typeLabel("all")}
          onPress={() => setSelectedType("all")}
          selected={selectedType === "all"}
          value="all"
        />
        {MEDIA_TYPES.map((type) => (
          <KeeplyChoice
            key={type}
            label={typeLabel(type)}
            onPress={() => setSelectedType(type)}
            selected={selectedType === type}
            value={type}
          />
        ))}
      </KeeplyChoiceRow>
      <KeeplyButton
        onPress={() => router.push("/item/form")}
        variant="secondary"
      >
        {t("search.manual")}
      </KeeplyButton>
      {loading ? <ActivityIndicator color={colors.accent} /> : null}
      {error ? (
        <KeeplyCard>
          <Text style={styles.error}>{error}</Text>
          <KeeplyButton
            onPress={() => void loadResults(1, true)}
            variant="secondary"
          >
            {t("search.retry")}
          </KeeplyButton>
        </KeeplyCard>
      ) : null}
      {partialFailure ? (
        <Text style={styles.warning}>{t("search.partialFailure")}</Text>
      ) : null}
      {!loading && query.trim().length >= 2 && !results.length && !error ? (
        <Text style={styles.body}>{t("search.empty")}</Text>
      ) : null}
      <FlatList
        contentContainerStyle={styles.list}
        data={results}
        keyExtractor={(item) => `${item.provider}:${item.externalId}`}
        ListHeaderComponent={
          results.length ? (
            <Text style={styles.section}>{t("search.results")}</Text>
          ) : undefined
        }
        ListFooterComponent={
          hasMore ? (
            <KeeplyButton
              disabled={loadingMore}
              onPress={() => void loadResults(page + 1, false)}
              variant="secondary"
            >
              {loadingMore ? t("common.loading") : t("history.loadMore")}
            </KeeplyButton>
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => void openPreview(item)}>
            <KeeplyCard>
              <View style={styles.resultHeader}>
                <Text style={styles.eyebrow}>
                  {providerLabel(item.provider)}
                </Text>
                <Text style={styles.eyebrow}>{typeLabel(item.mediaType)}</Text>
              </View>
              <Text style={styles.cardTitle}>{item.title}</Text>
              {item.subtitle ? (
                <Text style={styles.body}>{item.subtitle}</Text>
              ) : null}
              {item.releaseDate ? (
                <Text style={styles.caption}>{item.releaseDate}</Text>
              ) : null}
            </KeeplyCard>
          </Pressable>
        )}
        style={styles.flatList}
      />
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  description: { ...typography.body, color: colors.muted },
  section: { ...typography.heading, color: colors.ink },
  eyebrow: { ...typography.label, color: colors.accentStrong },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  caption: { ...typography.caption, color: colors.muted },
  warning: { ...typography.caption, color: colors.accentStrong },
  error: { ...typography.body, color: colors.danger },
  resultHeader: { flexDirection: "row", justifyContent: "space-between" },
  flatList: { flex: 1 },
  list: { gap: spacing.md, paddingVertical: spacing.lg },
});
