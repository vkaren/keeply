import { useCallback, useState } from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  KeeplyButton,
  KeeplyCard,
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
import { supabase } from "../../src/lib/supabase";
import { importGuestLibrary } from "../../src/data/import-guest";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

type ProfileFields = {
  displayName: string;
  shareSlug: string;
  bio: string;
  isPublic: boolean;
};

export default function ProfileScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileFields | null>(null);
  const [draft, setDraft] = useState<ProfileFields | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [libraryCount, setLibraryCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [progressCount, setProgressCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        const local = await getProfile(db);
        const session = await supabase?.auth.getSession();
        const hasAccount = Boolean(session?.data.session);
        if (active) {
          setSignedIn(hasAccount);
        }
        const remote = hasAccount
          ? await getRemoteProfile().catch(() => null)
          : null;
        if (active) {
          setProfile({
            displayName: local.displayName,
            shareSlug: remote?.username ?? local.shareSlug,
            isPublic: remote?.isPublic ?? local.isPublic,
            bio: remote?.bio ?? "",
          });
        }
        const [library, completed, inProgress] = await Promise.all([
          listLibraryItems(db, { pageSize: 1 }),
          listLibraryItems(db, {
            filters: { statuses: ["completed"] },
            pageSize: 1,
          }),
          listLibraryItems(db, {
            filters: { statuses: ["in_progress"] },
            pageSize: 1,
          }),
        ]);
        if (active) {
          setLibraryCount(library.total);
          setCompletedCount(completed.total);
          setProgressCount(inProgress.total);
        }
      }
      void load().catch(() => {
        if (active) {
          setMessage(t("errors.generic"));
        }
      });
      return () => {
        active = false;
      };
    }, [db, t]),
  );

  async function save() {
    if (!draft || saving) {
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      let next = draft;
      if (signedIn) {
        const input = {
          username: draft.shareSlug,
          bio: draft.bio,
          isPublic: draft.isPublic,
        };
        const remote = await getRemoteProfile();
        const saved = remote
          ? await updateRemoteProfile(input)
          : await createRemoteProfile(input);
        next = {
          ...draft,
          shareSlug: saved.username,
          bio: saved.bio,
          isPublic: saved.isPublic,
        };
      }
      const local = await updateProfile(db, next);
      setProfile({
        ...next,
        displayName: local.displayName,
        shareSlug: local.shareSlug,
      });
      setDraft(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("errors.generic"));
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    const result = await supabaseAuthRepository.signOut();
    if (!result.ok) {
      setMessage(result.message ?? t("errors.generic"));
      return;
    }
    setSignedIn(false);
    setDraft(null);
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
            {(profile?.displayName || t("common.appName"))
              .slice(0, 2)
              .toUpperCase()}
          </Text>
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroName}>{profile?.displayName}</Text>
          {signedIn && profile ? (
            <Text style={styles.body}>@{profile.shareSlug}</Text>
          ) : null}
        </View>
        <KeeplyButton
          disabled={!profile || Boolean(draft)}
          onPress={() => {
            setMessage("");
            setDraft(profile);
          }}
          variant="secondary"
          textStyle={styles.smallButton}
        >
          {t("common.edit")}
        </KeeplyButton>
      </View>
      <View style={styles.stats}>
        <View style={[styles.stat, { backgroundColor: colors.yellowSoft }]}>
          <Text style={styles.statNumber}>{libraryCount}</Text>
          <Text style={styles.statLabel}>{t("beta.library")}</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.greenSoft }]}>
          <Text style={styles.statNumber}>{completedCount}</Text>
          <Text style={styles.statLabel}>{t("beta.completed")}</Text>
        </View>
        <View style={[styles.stat, { backgroundColor: colors.blueSoft }]}>
          <Text style={styles.statNumber}>{progressCount}</Text>
          <Text style={styles.statLabel}>{t("beta.inProgress")}</Text>
        </View>
      </View>
      {draft ? (
        <KeeplyCard>
          {signedIn ? (
            <KeeplyField
              autoCapitalize="none"
              label={t("profile.username")}
              onChangeText={(shareSlug) => setDraft({ ...draft, shareSlug })}
              value={draft.shareSlug}
            />
          ) : null}
          <KeeplyField
            label={t("profile.displayName")}
            accessibilityLabel={t("profile.displayName")}
            onChangeText={(displayName) => setDraft({ ...draft, displayName })}
            value={draft.displayName}
          />
          {signedIn ? (
            <KeeplyField
              label={t("profile.bio")}
              multiline
              onChangeText={(bio) => setDraft({ ...draft, bio })}
              placeholder={t("profile.bioPlaceholder")}
              value={draft.bio}
            />
          ) : null}
          <View style={styles.preference}>
            <Text style={styles.section}>{t("profile.publicProfile")}</Text>
            <Switch
              accessibilityLabel={t("profile.publicProfile")}
              value={draft.isPublic}
              onValueChange={(isPublic) => setDraft({ ...draft, isPublic })}
              disabled={saving}
            />
          </View>
          <Text style={styles.body}>
            {t("profile.publicProfileDescription")}
          </Text>
          <KeeplyButton disabled={saving} onPress={() => void save()}>
            {t("profile.save")}
          </KeeplyButton>
          <KeeplyButton
            disabled={saving}
            onPress={() => {
              setDraft(null);
              setMessage("");
            }}
            variant="secondary"
          >
            {t("common.cancel")}
          </KeeplyButton>
        </KeeplyCard>
      ) : null}
      {message ? <Text style={styles.saved}>{message}</Text> : null}
      {signedIn ? (
        <>
          <KeeplyButton
            disabled={saving}
            variant="secondary"
            onPress={() => {
              setSaving(true);
              void importGuestLibrary(db)
                .then(() => {
                  router.replace("/");
                })
                .catch(() => {
                  setMessage(t("errors.generic"));
                })
                .finally(() => {
                  setSaving(false);
                });
            }}
          >
            {t("profile.importGuest")}
          </KeeplyButton>
          <KeeplyButton onPress={() => void signOut()} variant="secondary">
            {t("profile.signOut")}
          </KeeplyButton>
          <KeeplyButton onPress={confirmDeleteAccount} variant="secondary">
            {t("profile.deleteAccount")}
          </KeeplyButton>
        </>
      ) : (
        <>
          <KeeplyButton onPress={() => router.push("/auth/sign-up")}>
            {t("auth.signUp")}
          </KeeplyButton>
          <KeeplyButton
            onPress={() => router.push("/auth/sign-in")}
            variant="secondary"
          >
            {t("auth.signIn")}
          </KeeplyButton>
        </>
      )}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  preference: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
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
