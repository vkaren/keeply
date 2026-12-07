import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import { KeeplyCard, KeeplyScreen } from "../../src/components";
import {
  getProfile,
  getPublicProfile,
  type PublicProfile,
} from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function SharedProfileScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const { slug } = useLocalSearchParams<{ slug?: string }>();
  const [profile, setProfile] = useState<PublicProfile | null>(null);

  useEffect(() => {
    Promise.all([getProfile(db), getPublicProfile(db)]).then(
      ([current, shared]) => {
        if (current.shareSlug === slug) setProfile(shared);
      },
    );
  }, [db, slug]);

  if (!profile) {
    return (
      <KeeplyScreen>
        <Text style={styles.body}>{t("common.loading")}</Text>
      </KeeplyScreen>
    );
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("profile.shareTitle")}
      </Text>
      <Text style={styles.description}>{profile.profile.displayName}</Text>
      {profile.items.length === 0 ? (
        <KeeplyCard>
          <Text style={styles.body}>{t("profile.privateProfile")}</Text>
        </KeeplyCard>
      ) : null}
      {profile.items.map((item) => (
        <KeeplyCard key={item.id}>
          <Text style={styles.eyebrow}>{item.type}</Text>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.body}>{item.tags.join(" · ")}</Text>
          <Text style={styles.caption}>
            {t("item.consumedCount", { count: item.consumptionCount })}
          </Text>
        </KeeplyCard>
      ))}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  description: { ...typography.body, color: colors.muted },
  eyebrow: { ...typography.label, color: colors.accent },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  caption: { ...typography.caption, color: colors.muted },
  list: { gap: spacing.md },
});
