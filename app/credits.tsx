import { StyleSheet, Text, View } from "react-native";

import { KeeplyCard, KeeplyScreen } from "../src/components";
import { useTranslation } from "../src/i18n";
import { colors, spacing, typography } from "../src/theme";

export default function CreditsScreen() {
  const { t } = useTranslation();

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("credits.title")}
      </Text>
      <Text style={styles.description}>{t("credits.description")}</Text>
      <View style={styles.list}>
        <KeeplyCard>
          <Text style={styles.heading}>TMDB</Text>
          <Text style={styles.body}>{t("credits.tmdb")}</Text>
          <Text style={styles.source}>https://www.themoviedb.org</Text>
        </KeeplyCard>
        <KeeplyCard>
          <Text style={styles.heading}>RAWG</Text>
          <Text style={styles.body}>{t("credits.rawg")}</Text>
          <Text style={styles.source}>https://rawg.io</Text>
        </KeeplyCard>
        <KeeplyCard>
          <Text style={styles.heading}>Open Library</Text>
          <Text style={styles.body}>{t("credits.openLibrary")}</Text>
          <Text style={styles.source}>https://openlibrary.org</Text>
        </KeeplyCard>
        <KeeplyCard>
          <Text style={styles.heading}>Jikan</Text>
          <Text style={styles.body}>{t("credits.jikan")}</Text>
          <Text style={styles.source}>https://jikan.moe</Text>
        </KeeplyCard>
      </View>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  description: { ...typography.body, color: colors.muted },
  list: { gap: spacing.lg },
  heading: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  source: { ...typography.caption, color: colors.accent },
});
