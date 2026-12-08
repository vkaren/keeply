import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyField,
  KeeplyScreen,
} from "../../src/components";
import { getProfile, updateProfile } from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function ProfileScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [shareSlug, setShareSlug] = useState("guest");
  const [isPublic, setIsPublic] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getProfile(db).then((profile) => {
      setDisplayName(profile.displayName);
      setShareSlug(profile.shareSlug);
      setIsPublic(profile.isPublic);
    });
  }, [db]);

  async function save() {
    const profile = await updateProfile(db, {
      displayName,
      shareSlug,
      isPublic,
    });
    setDisplayName(profile.displayName);
    setShareSlug(profile.shareSlug);
    setMessage(t("common.save"));
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("profile.title")}
      </Text>
      <Text style={styles.description}>{t("profile.description")}</Text>
      <KeeplyCard>
        <KeeplyField
          label={t("profile.displayName")}
          onChangeText={setDisplayName}
          value={displayName}
        />
        <KeeplyField
          label="Slug"
          onChangeText={setShareSlug}
          value={shareSlug}
        />
        <Text style={styles.section}>{t("profile.publicProfile")}</Text>
        <Text style={styles.body}>{t("profile.publicProfileDescription")}</Text>
        <KeeplyChoiceRow>
          <KeeplyChoice
            label={t("common.confirm")}
            onPress={() => setIsPublic(true)}
            selected={isPublic}
            value="public"
          />
          <KeeplyChoice
            label={t("common.cancel")}
            onPress={() => setIsPublic(false)}
            selected={!isPublic}
            value="private"
          />
        </KeeplyChoiceRow>
        <KeeplyButton onPress={save}>{t("profile.save")}</KeeplyButton>
        {message ? <Text style={styles.saved}>{message}</Text> : null}
      </KeeplyCard>
      <KeeplyButton
        onPress={() => router.push(`/share/${shareSlug}`)}
        variant="secondary"
      >
        {t("profile.preview")}
      </KeeplyButton>
      <KeeplyButton onPress={() => router.push("/credits")} variant="secondary">
        {t("credits.title")}
      </KeeplyButton>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  description: { ...typography.body, color: colors.muted },
  section: { ...typography.label, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  saved: { ...typography.caption, color: colors.ink, textAlign: "center" },
});
