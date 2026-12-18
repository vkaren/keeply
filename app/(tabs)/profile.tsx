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
import { getProfile, listLibraryItems, updateProfile } from "../../src/data";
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
  const [libraryCount, setLibraryCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [progressCount, setProgressCount] = useState(0);

  useEffect(() => {
    getProfile(db).then((profile) => {
      setDisplayName(profile.displayName);
      setShareSlug(profile.shareSlug);
      setIsPublic(profile.isPublic);
    });
    listLibraryItems(db, { pageSize: 1000 }).then((result) => {
      setLibraryCount(result.items.length);
      setCompletedCount(
        result.items.filter((item) => item.status === "completed").length,
      );
      setProgressCount(
        result.items.filter((item) => item.status === "in_progress").length,
      );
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
      <View style={styles.profileHero}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(displayName || "SE").slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroName}>{displayName || "Keeply guest"}</Text>
          <Text style={styles.body}>@{shareSlug}</Text>
        </View>
        <KeeplyButton
          onPress={() => setMessage(t("common.edit"))}
          variant="secondary"
          textStyle={styles.smallButton}
        >
          {t("common.edit")}
        </KeeplyButton>
      </View>
      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: colors.yellowSoft }]}>
          <Text style={styles.statNumber}>{libraryCount}</Text>
          <Text style={styles.statLabel}>Library</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.greenSoft }]}>
          <Text style={styles.statNumber}>{completedCount}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.blueSoft }]}>
          <Text style={styles.statNumber}>{progressCount}</Text>
          <Text style={styles.statLabel}>In progress</Text>
        </View>
      </View>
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
  profileHero: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  heroCopy: { flex: 1 },
  heroName: { ...typography.heading, color: colors.ink },
  smallButton: { fontSize: 12 },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, borderRadius: 14, padding: spacing.md },
  statNumber: {
    ...typography.display,
    color: colors.ink,
    fontSize: 26,
    lineHeight: 30,
  },
  statLabel: { ...typography.caption, color: colors.ink },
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
