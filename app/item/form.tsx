import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  KeeplyButton,
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyField,
  KeeplyScreen,
} from "../../src/components";
import {
  clearItemDraft,
  createLibraryItem,
  getItemDraft,
  getLibraryItem,
  ITEM_STATUSES,
  MEDIA_TYPES,
  saveItemDraft,
  updateLibraryItem,
  type ItemStatus,
  type MediaType,
  type ProgressUnit,
} from "../../src/data";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

type ItemDraft = {
  title: string;
  type: MediaType;
  status: ItemStatus;
  progressValue: string;
  progressTotal: string;
  progressUnit: ProgressUnit | "";
  rating: number | null;
  tagsText: string;
  notesPrivate: string;
};

export default function ItemFormScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const itemId = typeof params.id === "string" ? params.id : undefined;
  const [draft, setDraft] = useState<ItemDraft>({
    title: "",
    type: "book",
    status: "planned",
    progressValue: "",
    progressTotal: "",
    progressUnit: "",
    rating: null,
    tagsText: "",
    notesPrivate: "",
  });
  const [error, setError] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (itemId) {
        const item = await getLibraryItem(db, itemId);
        if (active && item) {
          setDraft({
            title: item.title,
            type: item.type,
            status: item.status,
            progressValue: item.progressValue?.toString() ?? "",
            progressTotal: item.progressTotal?.toString() ?? "",
            progressUnit: item.progressUnit ?? "",
            rating: item.rating,
            tagsText: item.tags.join(", "),
            notesPrivate: item.notesPrivate,
          });
        }
      } else {
        const saved = await getItemDraft<ItemDraft>();
        if (active && saved) setDraft(saved);
      }
      if (active) setHydrated(true);
    })().catch(() => active && setError(t("errors.generic")));
    return () => {
      active = false;
    };
  }, [db, itemId, t]);

  useEffect(() => {
    if (!itemId && hydrated) void saveItemDraft(draft);
  }, [draft, hydrated, itemId]);

  const typeLabel = (type: MediaType) =>
    t(
      `item.${type === "book" ? "books" : type === "movie" ? "movies" : type === "series" ? "shows" : type === "game" ? "games" : "anime"}` as never,
    );
  const update = <K extends keyof ItemDraft>(key: K, value: ItemDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  async function submit() {
    setError("");
    try {
      const input = {
        title: draft.title,
        type: draft.type,
        status: draft.status,
        progressValue: draft.progressValue ? Number(draft.progressValue) : null,
        progressTotal: draft.progressTotal ? Number(draft.progressTotal) : null,
        progressUnit: draft.progressUnit || null,
        rating: draft.rating,
        tags: draft.tagsText.split(","),
        notesPrivate: draft.notesPrivate,
      };
      const item = itemId
        ? await updateLibraryItem(db, itemId, input)
        : await createLibraryItem(db, input);
      if (!item) throw new Error(t("errors.generic"));
      await clearItemDraft();
      router.replace(`/item/${item.id}`);
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : t("errors.generic"),
      );
    }
  }

  return (
    <KeeplyScreen>
      <View style={styles.form}>
        <Text accessibilityRole="header" style={styles.title}>
          {itemId ? t("item.editTitle") : t("item.addTitle")}
        </Text>
        <KeeplyField
          label={t("item.title")}
          onChangeText={(value) => update("title", value)}
          placeholder={t("item.title")}
          value={draft.title}
        />
        <Text style={styles.section}>{t("item.type")}</Text>
        <KeeplyChoiceRow>
          {MEDIA_TYPES.map((type) => (
            <KeeplyChoice
              key={type}
              label={typeLabel(type)}
              onPress={(value) => update("type", value)}
              selected={draft.type === type}
              value={type}
            />
          ))}
        </KeeplyChoiceRow>
        <Text style={styles.section}>{t("item.status")}</Text>
        <KeeplyChoiceRow>
          {ITEM_STATUSES.map((status) => (
            <KeeplyChoice
              key={status}
              label={statusLabel(status, t)}
              onPress={(value) => update("status", value)}
              selected={draft.status === status}
              value={status}
            />
          ))}
        </KeeplyChoiceRow>
        <Text style={styles.section}>{t("item.progress")}</Text>
        <KeeplyField
          keyboardType="decimal-pad"
          label={t("item.progressValue")}
          onChangeText={(value) => update("progressValue", value)}
          value={draft.progressValue}
        />
        <KeeplyField
          keyboardType="decimal-pad"
          label={t("item.progressTotal")}
          onChangeText={(value) => update("progressTotal", value)}
          value={draft.progressTotal}
        />
        <KeeplyChoiceRow>
          {(
            [
              "pages",
              "episodes",
              "percent",
              "hours",
              "custom",
            ] as ProgressUnit[]
          ).map((unit) => (
            <KeeplyChoice
              key={unit}
              label={unit}
              onPress={(value) => update("progressUnit", value)}
              selected={draft.progressUnit === unit}
              value={unit}
            />
          ))}
        </KeeplyChoiceRow>
        <Text style={styles.section}>{t("filters.rating")}</Text>
        <KeeplyChoiceRow>
          {["none", "1", "2", "3", "4", "5"].map((value) => (
            <KeeplyChoice
              key={value}
              label={value === "none" ? "—" : `${value} ★`}
              onPress={(selected) =>
                update("rating", selected === "none" ? null : Number(selected))
              }
              selected={
                value === "none"
                  ? draft.rating === null
                  : draft.rating === Number(value)
              }
              value={value}
            />
          ))}
        </KeeplyChoiceRow>
        <KeeplyField
          label={t("item.tags")}
          onChangeText={(value) => update("tagsText", value)}
          placeholder={t("item.tagsPlaceholder")}
          value={draft.tagsText}
        />
        <KeeplyField
          label={t("item.privateNotes")}
          multiline
          onChangeText={(value) => update("notesPrivate", value)}
          placeholder={t("item.notesPlaceholder")}
          style={styles.multiline}
          value={draft.notesPrivate}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <KeeplyButton onPress={submit}>{t("item.saveItem")}</KeeplyButton>
      </View>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg, paddingBottom: spacing.xxl },
  title: { ...typography.display, color: colors.ink },
  section: { ...typography.label, color: colors.ink },
  multiline: { minHeight: 120, textAlignVertical: "top" },
  error: { ...typography.body, color: colors.danger },
});

function statusLabel(
  status: ItemStatus,
  t: ReturnType<typeof useTranslation>["t"],
) {
  const labels: Record<ItemStatus, string> = {
    planned: t("status.planned"),
    in_progress: t("status.inProgress"),
    completed: t("status.completed"),
    paused: t("status.paused"),
    dropped: t("status.dropped"),
  };
  return labels[status];
}
