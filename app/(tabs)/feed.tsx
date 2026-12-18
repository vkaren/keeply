import { useEffect, useState } from "react";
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
  const { t } = useTranslation();
  const [tab, setTab] = useState<"friends" | "notifications">("friends");
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    void getFeed()
      .then(setEvents)
      .catch(() => setEvents([]));
  }, []);
  useEffect(() => {
    if (!showSearch || query.trim().length < 2) {
      setUsers([]);
      return;
    }
    const timeout = setTimeout(() => {
      void searchUsers(query)
        .then(setUsers)
        .catch(() => setUsers([]));
    }, 250);
    return () => clearTimeout(timeout);
  }, [query, showSearch]);

  return (
    <KeeplyScreen>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Activity
        </Text>
        <Pressable onPress={() => setShowSearch((value) => !value)}>
          <Text style={styles.find}>Find friends</Text>
        </Pressable>
      </View>
      <KeeplyChoiceRow>
        <KeeplyChoice
          label="Friends"
          onPress={() => setTab("friends")}
          selected={tab === "friends"}
          value="friends"
        />
        <KeeplyChoice
          label="Notifications"
          onPress={() => setTab("notifications")}
          selected={tab === "notifications"}
          value="notifications"
        />
      </KeeplyChoiceRow>
      {showSearch ? (
        <KeeplyCard>
          <KeeplyField
            autoCapitalize="none"
            label="Find friends"
            onChangeText={setQuery}
            placeholder="Search by username"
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
                onPress={() => void followUser(user.id)}
                textStyle={styles.followText}
                variant="secondary"
              >
                Follow
              </KeeplyButton>
            </View>
          ))}
          {isSupabaseConfigured && query.length > 1 && !users.length ? (
            <Text style={styles.body}>No public users found.</Text>
          ) : null}
        </KeeplyCard>
      ) : null}
      {!isSupabaseConfigured ? (
        <KeeplyCard>
          <Text style={styles.body}>
            Connect an account to search and follow friends.
          </Text>
        </KeeplyCard>
      ) : null}
      {tab === "notifications" ? (
        <KeeplyCard>
          <Text style={styles.eventTitle}>You are all caught up.</Text>
          <Text style={styles.body}>
            New follows and activity will appear here.
          </Text>
        </KeeplyCard>
      ) : null}
      {tab === "friends" && !events.length ? (
        <Text style={styles.body}>{t("social.emptyFeed")}</Text>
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
                    {event.actor.username}{" "}
                    {event.activityType.replaceAll("_", " ")}
                  </Text>
                  <Text style={styles.body}>{event.title}</Text>
                </View>
                <Text style={styles.time}>now</Text>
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
  find: { ...typography.label, color: colors.accent },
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
