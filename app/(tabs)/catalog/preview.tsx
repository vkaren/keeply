import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyField,
  KeeplyScreen,
} from "../../../src/components";
import {
  clearCatalogSelection,
  catalogResultToLibraryInput,
  getCatalogSelection,
  type CatalogResult,
} from "../../../src/catalog";
import { createLibraryItem, findLibraryItemBySource } from "../../../src/data";
import { useTranslation } from "../../../src/i18n";
import { colors, typography } from "../../../src/theme";

export default function CatalogPreviewScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [result, setResult] = useState<CatalogResult | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getCatalogSelection()
      .then((selection) => {
        setResult(selection);
        setTitle(selection?.title ?? "");
      })
      .catch(() => {
        setError(t("errors.generic"));
      });
  }, [t]);

  async function importResult() {
    if (!result || !title.trim()) {
      setError(t("item.title"));
      return;
    }

    setSaving(true);
    setError("");
    try {
      const duplicate = await findLibraryItemBySource(
        db,
        result.provider,
        result.externalId,
      );
      if (duplicate) {
        await clearCatalogSelection();
        router.replace(`/item/${duplicate.id}`);
        return;
      }

      const item = await createLibraryItem(
        db,
        catalogResultToLibraryInput(result, title),
      );
      await clearCatalogSelection();
      if (item) {
        router.replace(`/item/${item.id}`);
      }
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : t("errors.generic"),
      );
    } finally {
      setSaving(false);
    }
  }

  if (!result) {
    return (
      <KeeplyScreen>
        <Text style={styles.error}>{error || t("search.empty")}</Text>
        <KeeplyButton onPress={() => router.back()} variant="secondary">
          {t("common.back")}
        </KeeplyButton>
      </KeeplyScreen>
    );
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("search.preview")}
      </Text>
      <KeeplyCard>
        <Text style={styles.eyebrow}>{providerLabel(result)}</Text>
        <Text style={styles.heading}>{result.title}</Text>
        {result.subtitle ? (
          <Text style={styles.body}>{result.subtitle}</Text>
        ) : null}
        {result.description ? (
          <Text style={styles.body}>{result.description}</Text>
        ) : null}
        {result.releaseDate ? (
          <Text style={styles.caption}>{result.releaseDate}</Text>
        ) : null}
        <Text style={styles.caption}>{result.sourceUrl}</Text>
        <Text style={styles.caption}>{result.attribution}</Text>
      </KeeplyCard>
      <KeeplyField
        label={t("item.title")}
        onChangeText={setTitle}
        value={title}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <KeeplyButton disabled={saving} onPress={() => void importResult()}>
        {saving ? t("common.loading") : t("search.import")}
      </KeeplyButton>
      <KeeplyButton onPress={() => router.back()} variant="secondary">
        {t("common.cancel")}
      </KeeplyButton>
    </KeeplyScreen>
  );
}

function providerLabel(result: CatalogResult) {
  const providers: Record<CatalogResult["provider"], string> = {
    open_library: "Open Library",
    tmdb: "TMDB",
    rawg: "RAWG",
    jikan: "Jikan",
  };
  return `${providers[result.provider]} · ${result.mediaType}`;
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  eyebrow: { ...typography.label, color: colors.accentStrong },
  heading: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  caption: { ...typography.caption, color: colors.muted },
  error: { ...typography.body, color: colors.danger },
});
