import { StyleSheet, Text } from "react-native";

import { KeeplyCard, KeeplyScreen } from "../../src/components";
import { useTranslation } from "../../src/i18n";
import { colors, typography } from "../../src/theme";

export default function ProfileScreen() {
  const { t } = useTranslation();

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("profile.title")}
      </Text>
      <Text style={styles.description}>{t("profile.description")}</Text>
      <KeeplyCard>
        <Text style={styles.body}>{t("profile.comingSoon")}</Text>
      </KeeplyCard>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  description: { ...typography.body, color: colors.muted },
  body: { ...typography.body, color: colors.ink },
});
