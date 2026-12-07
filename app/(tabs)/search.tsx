import { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import { KeeplyCard, KeeplyField, KeeplyScreen } from "../../src/components";
import { listLibraryItems, type LibraryItem } from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function SearchScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<LibraryItem[]>([]);

  useEffect(() => {
    let active = true;
    listLibraryItems(db, { filters: { query }, pageSize: 1000 }).then(
      (result) => {
        if (active) setItems(result.items);
      },
    );
    return () => {
      active = false;
    };
  }, [db, query]);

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
      <FlatList
        contentContainerStyle={styles.list}
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/item/${item.id}`)}>
            <KeeplyCard>
              <Text style={styles.eyebrow}>{item.type}</Text>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.body}>{item.tags.join(" · ")}</Text>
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
  eyebrow: { ...typography.label, color: colors.accent },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.caption, color: colors.muted },
  flatList: { flex: 1 },
  list: { gap: spacing.md, paddingVertical: spacing.lg },
});
