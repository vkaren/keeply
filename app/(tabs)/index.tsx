import { StyleSheet, Text, View } from "react-native";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyScreen,
  KeeplyStamp,
} from "../../src/components";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function LibraryScreen() {
  const { t } = useTranslation();

  return (
    <KeeplyScreen>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>{t("common.appName")}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {t("library.title")}
        </Text>
      </View>
      <KeeplyCard>
        <Text style={styles.cardTitle}>{t("library.emptyTitle")}</Text>
        <Text style={styles.body}>{t("library.emptyDescription")}</Text>
        <KeeplyButton>{t("library.addItem")}</KeeplyButton>
      </KeeplyCard>
      <View style={styles.statRow}>
        <KeeplyStamp count={0} label={t("item.neverConsumed")} />
        <Text style={styles.body}>{t("library.all")}</Text>
      </View>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  header: { gap: spacing.sm },
  eyebrow: { ...typography.label, color: colors.accent },
  title: { ...typography.display, color: colors.ink },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  statRow: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
});
