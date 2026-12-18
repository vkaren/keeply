import { useCallback, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  deleteConsumption,
  deleteLibraryItem,
  elapsedFrom,
  formatDateKey,
  getLibraryItem,
  listConsumptionEvents,
  type ConsumptionEvent,
  type LibraryItem,
} from "../../../../src/data";
import {
  KeeplyButton,
  KeeplyCard,
  KeeplyScreen,
  KeeplyStamp,
} from "../../../../src/components";
import { useTranslation } from "../../../../src/i18n";
import { colors, spacing, typography } from "../../../../src/theme";

export default function ItemDetailScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const itemId = typeof params.id === "string" ? params.id : "";
  const [item, setItem] = useState<LibraryItem | null>(null);
  const [events, setEvents] = useState<ConsumptionEvent[]>([]);
  const [error, setError] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [confirmingEventId, setConfirmingEventId] = useState<string | null>(
    null,
  );
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);
  const [eventDeleteError, setEventDeleteError] = useState("");

  const load = useCallback(async () => {
    if (!itemId) {
      return;
    }
    try {
      const [nextItem, nextEvents] = await Promise.all([
        getLibraryItem(db, itemId),
        listConsumptionEvents(db, itemId),
      ]);
      setItem(nextItem);
      setEvents(nextEvents);
      setError(false);
    } catch {
      setError(true);
    }
  }, [db, itemId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function removeItem() {
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteLibraryItem(db, itemId);
      router.replace("/");
    } catch (deleteException) {
      setDeleteError(
        deleteException instanceof Error
          ? deleteException.message
          : t("errors.generic"),
      );
    } finally {
      setDeleting(false);
    }
  }

  async function removeEvent(eventId: string) {
    setDeletingEventId(eventId);
    setEventDeleteError("");
    try {
      await deleteConsumption(db, eventId);
      setConfirmingEventId(null);
      await load();
    } catch (deleteException) {
      setEventDeleteError(
        deleteException instanceof Error
          ? deleteException.message
          : t("errors.generic"),
      );
    } finally {
      setDeletingEventId(null);
    }
  }

  const backButton = (
    <KeeplyButton
      onPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/(tabs)");
        }
      }}
      style={styles.backButton}
      variant="secondary"
    >
      {t("common.back")}
    </KeeplyButton>
  );

  if (error) {
    return (
      <KeeplyScreen>
        {backButton}
        <Text style={styles.error}>{t("errors.generic")}</Text>
        <KeeplyButton onPress={() => void load()}>
          {t("common.retry")}
        </KeeplyButton>
      </KeeplyScreen>
    );
  }

  if (!item) {
    return (
      <KeeplyScreen>
        {backButton}
        <Text style={styles.body}>{t("common.loading")}</Text>
      </KeeplyScreen>
    );
  }

  return (
    <KeeplyScreen>
      {backButton}
      {item.coverUrl ? (
        <Image
          accessibilityLabel={`${t("item.cover")} · ${item.title}`}
          resizeMode="contain"
          source={{ uri: item.coverUrl }}
          style={styles.cover}
        />
      ) : null}
      <View style={styles.header}>
        <Text style={styles.eyebrow}>{item.type}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {item.title}
        </Text>
        <Text style={styles.body}>{statusLabel(item.status, t)}</Text>
      </View>
      <KeeplyCard>
        <View style={styles.stats}>
          <KeeplyStamp
            count={item.consumptionCount}
            label={t("item.consumedCount", { count: item.consumptionCount })}
          />
          <View style={styles.statCopy}>
            <Text style={styles.body}>
              {t("item.firstConsumed")}:{" "}
              {item.firstConsumedOn ? formatDateKey(item.firstConsumedOn) : "—"}
            </Text>
            <Text style={styles.body}>
              {t("item.lastConsumed")}:{" "}
              {item.lastConsumedOn ? elapsedFrom(item.lastConsumedOn) : "—"}
            </Text>
            {item.progressUnit ? (
              <Text style={styles.body}>
                {t("item.progress")}: {item.progressValue ?? 0}
                {item.progressTotal ? ` / ${item.progressTotal}` : ""}{" "}
                {item.progressUnit}
              </Text>
            ) : null}
          </View>
        </View>
        {item.tags.length ? (
          <Text style={styles.caption}>{item.tags.join(" · ")}</Text>
        ) : null}
        {item.notesPrivate ? (
          <Text style={styles.privateNote}>{item.notesPrivate}</Text>
        ) : null}
        {item.source ? (
          <Text style={styles.caption}>
            {t("search.source")}: {item.source.provider} ·{" "}
            {item.source.sourceUrl}
          </Text>
        ) : null}
      </KeeplyCard>
      <View style={styles.actions}>
        <KeeplyButton onPress={() => router.push(`/item/${item.id}/consume`)}>
          {t("item.markConsumed")}
        </KeeplyButton>
        <KeeplyButton
          onPress={() => router.push(`/item/form?id=${item.id}`)}
          variant="secondary"
        >
          {t("common.edit")}
        </KeeplyButton>
        {!confirmingDelete ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setDeleteError("");
              setConfirmingDelete(true);
            }}
          >
            <Text style={styles.delete}>{t("item.removeFromLibrary")}</Text>
          </Pressable>
        ) : null}
      </View>
      {confirmingDelete ? (
        <KeeplyCard>
          <Text style={styles.body}>{t("item.deleteConfirm")}</Text>
          {deleteError ? <Text style={styles.error}>{deleteError}</Text> : null}
          <View style={styles.confirmationActions}>
            <KeeplyButton
              disabled={deleting}
              onPress={() => setConfirmingDelete(false)}
              variant="secondary"
            >
              {t("common.cancel")}
            </KeeplyButton>
            <KeeplyButton disabled={deleting} onPress={() => void removeItem()}>
              {deleting ? t("common.loading") : t("common.delete")}
            </KeeplyButton>
          </View>
        </KeeplyCard>
      ) : null}
      <Text style={styles.section}>{t("history.timeline")}</Text>
      {events.length === 0 ? (
        <Text style={styles.body}>{t("item.noHistory")}</Text>
      ) : null}
      {events.map((event) => (
        <KeeplyCard key={event.id}>
          <View style={styles.eventHeader}>
            <Text style={styles.eventDate}>
              {formatDateKey(event.consumedOn)}
            </Text>
            {event.rating !== null ? (
              <Text style={styles.rating}>{event.rating} ★</Text>
            ) : null}
          </View>
          {event.comment ? (
            <Text style={styles.body}>{event.comment}</Text>
          ) : null}
          {event.contextPrivate ? (
            <Text style={styles.privateNote}>{event.contextPrivate}</Text>
          ) : null}
          <View style={styles.eventActions}>
            <Pressable
              onPress={() =>
                router.push(`/item/${item.id}/consume?eventId=${event.id}`)
              }
            >
              <Text style={styles.link}>{t("common.edit")}</Text>
            </Pressable>
            {confirmingEventId !== event.id ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setEventDeleteError("");
                  setConfirmingEventId(event.id);
                }}
              >
                <Text style={styles.delete}>{t("common.delete")}</Text>
              </Pressable>
            ) : null}
          </View>
          {confirmingEventId === event.id ? (
            <View style={styles.confirmation}>
              <Text style={styles.body}>
                {t("item.deleteConsumptionConfirm")}
              </Text>
              {eventDeleteError ? (
                <Text style={styles.error}>{eventDeleteError}</Text>
              ) : null}
              <View style={styles.confirmationActions}>
                <KeeplyButton
                  disabled={deletingEventId === event.id}
                  onPress={() => setConfirmingEventId(null)}
                  variant="secondary"
                >
                  {t("common.cancel")}
                </KeeplyButton>
                <KeeplyButton
                  disabled={deletingEventId === event.id}
                  onPress={() => void removeEvent(event.id)}
                >
                  {deletingEventId === event.id
                    ? t("common.loading")
                    : t("common.delete")}
                </KeeplyButton>
              </View>
            </View>
          ) : null}
        </KeeplyCard>
      ))}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  cover: { width: "100%", height: 240, alignSelf: "center" },
  backButton: { alignSelf: "flex-start" },
  header: { gap: spacing.sm },
  eyebrow: { ...typography.label, color: colors.accent },
  title: { ...typography.display, color: colors.ink },
  section: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  caption: { ...typography.caption, color: colors.muted },
  privateNote: { ...typography.body, color: colors.ink, fontStyle: "italic" },
  stats: { flexDirection: "row", alignItems: "center", gap: spacing.xl },
  statCopy: { flex: 1, gap: spacing.sm },
  actions: { gap: spacing.md },
  confirmation: { gap: spacing.md },
  confirmationActions: { gap: spacing.md },
  delete: { ...typography.label, color: colors.danger, textAlign: "center" },
  eventHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  eventDate: { ...typography.heading, color: colors.ink },
  rating: { ...typography.label, color: colors.accent },
  eventActions: { flexDirection: "row", gap: spacing.xl },
  link: { ...typography.label, color: colors.ink },
  error: { ...typography.body, color: colors.danger },
});

function statusLabel(
  status: LibraryItem["status"],
  t: ReturnType<typeof useTranslation>["t"],
) {
  const labels: Record<LibraryItem["status"], string> = {
    planned: t("status.planned"),
    in_progress: t("status.inProgress"),
    completed: t("status.completed"),
    paused: t("status.paused"),
    dropped: t("status.dropped"),
  };
  return labels[status];
}
