import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyField,
  KeeplyScreen,
} from "../../src/components";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";
import {
  followUser,
  getFeed,
  searchUsers,
  type ActivityEvent,
  type UserSummary,
} from "../../src/social";
import { isSupabaseConfigured } from "../../src/lib/supabase";

export default function FeedScreen() {
  const { locale, t } = useTranslation();
  const [tab, setTab] = useState<"friends" | "notifications">("friends");
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [error, setError] = useState(false);
  const [reload, setReload] = useState(0);
  const [following, setFollowing] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setEvents([]);
      setError(false);
      void getFeed()
        .then((items) => {
          if (active) {
            setEvents(items);
          }
        })
        .catch(() => {
          if (active && isSupabaseConfigured) {
            setError(true);
          }
        });
      return () => {
        active = false;
      };
    }, [reload]),
  );
  useEffect(() => {
    if (!showSearch || query.trim().length < 2) {
      setUsers([]);
      return;
    }
    let active = true;
    const timeout = setTimeout(() => {
      void searchUsers(query)
        .then((items) => {
          if (active) {
            setUsers(items);
          }
        })
        .catch(() => {
          if (active) {
            setUsers([]);
            setError(true);
          }
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [query, showSearch]);

  return (
    <KeeplyScreen>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("navigation.activity")}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowSearch((value) => !value)}
        >
          <Text style={styles.find}>{t("social.users")}</Text>
        </Pressable>
      </View>
      <KeeplyChoiceRow>
        <KeeplyChoice
          label={t("beta.friends")}
          onPress={() => setTab("friends")}
          selected={tab === "friends"}
          value="friends"
        />
        <KeeplyChoice
          label={t("beta.notifications")}
          onPress={() => setTab("notifications")}
          selected={tab === "notifications"}
          value="notifications"
        />
      </KeeplyChoiceRow>
      {showSearch ? (
        <KeeplyCard>
          <KeeplyField
            autoCapitalize="none"
            label={t("social.users")}
            onChangeText={setQuery}
            placeholder={t("social.userSearchPlaceholder")}
            value={query}
          />
          {users.map((user) => (
            <View key={user.id} style={styles.userRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.username.slice(0, 2).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.username}>@{user.username}</Text>
              <KeeplyButton
                disabled={following !== null}
                onPress={() => {
                  setFollowing(user.id);
                  void followUser(user.id)
                    .then(() => {
                      setUsers((current) =>
                        current.filter((entry) => entry.id !== user.id),
                      );
                      setReload((value) => value + 1);
                    })
                    .catch(() => {
                      setError(true);
                    })
                    .finally(() => {
                      setFollowing(null);
                    });
                }}
                textStyle={styles.followText}
                variant="secondary"
              >
                {t("social.follow")}
              </KeeplyButton>
            </View>
          ))}
          {isSupabaseConfigured && query.length > 1 && !users.length ? (
            <Text style={styles.body}>{t("beta.noUsers")}</Text>
          ) : null}
        </KeeplyCard>
      ) : null}
      {!isSupabaseConfigured ? (
        <KeeplyCard>
          <Text style={styles.body}>{t("beta.connect")}</Text>
        </KeeplyCard>
      ) : null}
      {tab === "notifications" ? (
        <KeeplyCard>
          <Text style={styles.eventTitle}>{t("beta.caughtUp")}</Text>
          <Text style={styles.body}>{t("beta.notificationsEmpty")}</Text>
        </KeeplyCard>
      ) : null}
      {tab === "friends" && !events.length ? (
        <Text style={styles.body}>{t("social.emptyFeed")}</Text>
      ) : null}
      {error ? (
        <KeeplyCard>
          <Text accessibilityRole="alert">{t("errors.generic")}</Text>
          <KeeplyButton
            onPress={() => {
              setReload((value) => value + 1);
            }}
          >
            {t("common.retry")}
          </KeeplyButton>
        </KeeplyCard>
      ) : null}
      {tab === "friends"
        ? events.map((event) => (
            <KeeplyCard key={event.id}>
              <View style={styles.eventHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {event.actor.username.slice(0, 2).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.eventCopy}>
                  <Text style={styles.eventTitle}>
                    {event.actor.username} {t(`beta.${event.activityType}`)}
                  </Text>
                  <Text style={styles.body}>{event.title}</Text>
                </View>
                <Text style={styles.time}>
                  {new Intl.DateTimeFormat(locale, {
                    month: "short",
                    day: "numeric",
                  }).format(new Date(event.occurredAt))}
                </Text>
              </View>
            </KeeplyCard>
          ))
        : null}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { ...typography.display, color: colors.ink },
  find: { ...typography.label, color: colors.accentStrong },
  body: { ...typography.body, color: colors.muted },
  eventHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  eventCopy: { flex: 1 },
  eventTitle: { ...typography.label, color: colors.ink },
  time: { ...typography.caption, color: colors.muted },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.yellowSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { ...typography.heading, color: colors.ink, fontSize: 16 },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  username: { ...typography.label, color: colors.ink, flex: 1 },
  followText: { color: colors.ink, fontSize: 12 },
});
