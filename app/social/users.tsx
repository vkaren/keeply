import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyField,
  KeeplyScreen,
} from "../../src/components";
import { followUser, searchUsers, type UserSummary } from "../../src/social";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function UserSearchScreen() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [message, setMessage] = useState("");

  async function search() {
    if (query.trim().length < 2) {
      setUsers([]);
      return;
    }
    try {
      setUsers(await searchUsers(query));
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("errors.generic"));
    }
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("social.users")}
      </Text>
      <KeeplyField
        autoCapitalize="none"
        label={t("social.users")}
        onChangeText={setQuery}
        placeholder={t("social.userSearchPlaceholder")}
        value={query}
      />
      <KeeplyButton onPress={() => void search()}>
        {t("common.search")}
      </KeeplyButton>
      {message ? <Text style={styles.error}>{message}</Text> : null}
      {users.map((user) => (
        <KeeplyCard key={user.id}>
          <View style={styles.row}>
            <Text style={styles.cardTitle}>@{user.username}</Text>
            <KeeplyButton
              onPress={() => void followUser(user.id)}
              variant="secondary"
            >
              {t("social.follow")}
            </KeeplyButton>
          </View>
          {user.bio ? <Text style={styles.body}>{user.bio}</Text> : null}
        </KeeplyCard>
      ))}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  error: { ...typography.body, color: colors.danger },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
  },
});
