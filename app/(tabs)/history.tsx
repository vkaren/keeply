import { StyleSheet, Text } from "react-native";

import { KeeplyCard, KeeplyScreen } from "../../src/components";
import { useTranslation } from "../../src/i18n";
import { colors, typography } from "../../src/theme";

export default function HistoryScreen() {
  const { t } = useTranslation();

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("history.title")}
      </Text>
      <KeeplyCard>
        <Text style={styles.cardTitle}>{t("history.emptyTitle")}</Text>
        <Text style={styles.body}>{t("history.emptyDescription")}</Text>
      </KeeplyCard>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
});
