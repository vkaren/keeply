import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";

import { KeeplyCard, KeeplyScreen } from "../../src/components";
import { getFeed, type ActivityEvent } from "../../src/social";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function FeedScreen() {
  const { t } = useTranslation();
  const [events, setEvents] = useState<ActivityEvent[]>([]);

  useEffect(() => {
    void getFeed()
      .then(setEvents)
      .catch(() => setEvents([]));
  }, []);

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("social.feed")}
      </Text>
      <Text style={styles.description}>{t("social.feedDescription")}</Text>
      {!events.length ? (
        <Text style={styles.body}>{t("social.emptyFeed")}</Text>
      ) : null}
      {events.map((event) => (
        <KeeplyCard key={event.id}>
          <Text style={styles.eyebrow}>@{event.actor.username}</Text>
          <Text style={styles.cardTitle}>{event.title}</Text>
          <Text style={styles.body}>
            {event.activityType.replaceAll("_", " ")}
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
  list: { gap: spacing.md },
});
