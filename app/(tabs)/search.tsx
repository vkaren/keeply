import { StyleSheet, Text, TextInput } from "react-native";

import { KeeplyScreen } from "../../src/components";
import { useTranslation } from "../../src/i18n";
import { colors, radii, spacing, typography } from "../../src/theme";

export default function SearchScreen() {
  const { t } = useTranslation();

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("search.title")}
      </Text>
      <Text style={styles.description}>{t("search.description")}</Text>
      <TextInput
        accessibilityLabel={t("search.placeholder")}
        placeholder={t("search.placeholder")}
        placeholderTextColor={colors.muted}
        style={styles.input}
      />
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  description: { ...typography.body, color: colors.muted },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: radii.md,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    padding: spacing.lg,
  },
});
