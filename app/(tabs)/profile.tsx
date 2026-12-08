import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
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
import {
  createRemoteProfile,
  deleteAccount,
  getRemoteProfile,
  updateRemoteProfile,
} from "../../src/social";
import { supabaseAuthRepository } from "../../src/auth";
import { isSupabaseConfigured } from "../../src/lib/supabase";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function ProfileScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [shareSlug, setShareSlug] = useState("guest");
  const [bio, setBio] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [avatarSeed, setAvatarSeed] = useState("guest");
  const [message, setMessage] = useState("");

  useEffect(() => {
    getProfile(db).then((profile) => {
      setDisplayName(profile.displayName);
      setShareSlug(profile.shareSlug);
      setIsPublic(profile.isPublic);
    });
    if (isSupabaseConfigured) {
      getRemoteProfile()
        .then((profile) => {
          if (profile) {
            setShareSlug(profile.username);
            setBio(profile.bio);
            setIsPublic(profile.isPublic);
            setAvatarSeed(profile.avatarSeed);
          }
        })
        .catch(() => undefined);
    }
  }, [db]);

  async function save() {
    try {
      const profile = await updateProfile(db, {
        displayName,
        shareSlug,
        isPublic,
      });
      setDisplayName(profile.displayName);
      setShareSlug(profile.shareSlug);
      if (isSupabaseConfigured) {
        const remote = await getRemoteProfile();
        const saved = remote
          ? await updateRemoteProfile({
              username: shareSlug,
              bio,
              isPublic,
            })
          : await createRemoteProfile({ username: shareSlug, bio });
        setShareSlug(saved.username);
        setBio(saved.bio);
        setAvatarSeed(saved.avatarSeed);
      }
      setMessage(t("common.save"));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("errors.generic"));
    }
  }

  async function signOut() {
    const result = await supabaseAuthRepository.signOut();
    if (!result.ok) {
      setMessage(result.message ?? t("errors.generic"));
      return;
    }
    router.replace("/");
  }

  function confirmDeleteAccount() {
    Alert.alert(t("profile.deleteAccount"), t("profile.deleteAccountConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("common.delete"),
        style: "destructive",
        onPress: () => {
          void deleteAccount()
            .then(() => router.replace("/"))
            .catch((error) => {
              setMessage(
                error instanceof Error ? error.message : t("errors.generic"),
              );
            });
        },
      },
    ]);
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("profile.title")}
      </Text>
      <Text style={styles.description}>{t("profile.description")}</Text>
      <KeeplyCard>
        {isSupabaseConfigured ? (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {avatarSeed.slice(0, 2).toUpperCase()}
            </Text>
          </View>
        ) : null}
        {isSupabaseConfigured ? (
          <KeeplyField
            autoCapitalize="none"
            label={t("profile.username")}
            onChangeText={setShareSlug}
            value={shareSlug}
          />
        ) : null}
        <KeeplyField
          label={t("profile.displayName")}
          onChangeText={setDisplayName}
          value={displayName}
        />
        {isSupabaseConfigured ? (
          <KeeplyField
            label={t("profile.bio")}
            multiline
            onChangeText={setBio}
            placeholder={t("profile.bioPlaceholder")}
            value={bio}
          />
        ) : null}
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
      {isSupabaseConfigured ? (
        <>
          <KeeplyButton
            onPress={() => router.push("/social/users")}
            variant="secondary"
          >
            {t("social.users")}
          </KeeplyButton>
          <KeeplyButton
            onPress={() => router.push("/social/lists")}
            variant="secondary"
          >
            {t("social.lists")}
          </KeeplyButton>
        </>
      ) : null}
      {isSupabaseConfigured ? (
        <>
          <KeeplyButton onPress={() => void signOut()} variant="secondary">
            {t("profile.signOut")}
          </KeeplyButton>
          <KeeplyButton onPress={confirmDeleteAccount} variant="secondary">
            {t("profile.deleteAccount")}
          </KeeplyButton>
        </>
      ) : null}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  description: { ...typography.body, color: colors.muted },
  section: { ...typography.label, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  saved: { ...typography.caption, color: colors.ink, textAlign: "center" },
  avatar: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.accent,
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
  avatarText: { ...typography.heading, color: colors.surface },
});
