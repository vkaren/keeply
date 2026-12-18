import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";

import {
  clearConsumptionDraft,
  createConsumption,
  getConsumptionDraft,
  listConsumptionEvents,
  saveConsumptionDraft,
  toDateKey,
  updateConsumption,
} from "../../../../src/data";
import {
  KeeplyBackButton,
  KeeplyButton,
  KeeplyChoice,
  KeeplyChoiceRow,
  KeeplyField,
  KeeplyScreen,
} from "../../../../src/components";
import { useTranslation } from "../../../../src/i18n";
import { colors, spacing, typography } from "../../../../src/theme";

type ConsumptionDraft = {
  operationId?: string;
  consumedOn: string;
  comment: string;
  rating: number | null;
  contextPrivate: string;
};

export default function ConsumptionFormScreen() {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; eventId?: string }>();
  const itemId = typeof params.id === "string" ? params.id : "";
  const eventId =
    typeof params.eventId === "string" ? params.eventId : undefined;
  const [draft, setDraft] = useState<ConsumptionDraft>({
    consumedOn: toDateKey(),
    comment: "",
    rating: null,
    contextPrivate: "",
  });
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const [saving, setSaving] = useState(false);
  const operationId = useRef(
    `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      if (eventId) {
        const event = (await listConsumptionEvents(db, itemId)).find(
          (entry) => entry.id === eventId,
        );
        if (active && event) {
          setDraft({
            consumedOn: event.consumedOn,
            comment: event.comment,
            rating: event.rating,
            contextPrivate: event.contextPrivate,
          });
        }
      } else {
        const saved = await getConsumptionDraft<ConsumptionDraft>(itemId);
        if (active && saved) {
          setDraft(saved);
          operationId.current = saved.operationId ?? operationId.current;
        }
      }
      if (active) setHydrated(true);
    })().catch(() => active && setError(t("errors.generic")));
    return () => {
      active = false;
    };
  }, [db, eventId, itemId, t]);

  useEffect(() => {
    if (!eventId && hydrated) {
      void saveConsumptionDraft(itemId, {
        ...draft,
        operationId: operationId.current,
      }).catch(() => setError(t("errors.generic")));
    }
  }, [draft, eventId, hydrated, itemId]);

  const update = <K extends keyof ConsumptionDraft>(
    key: K,
    value: ConsumptionDraft[K],
  ) => setDraft((current) => ({ ...current, [key]: value }));

  async function submit() {
    if (submitting.current || !hydrated) {
      return;
    }
    submitting.current = true;
    setSaving(true);
    setError("");
    try {
      if (eventId) {
        await updateConsumption(db, eventId, draft);
      } else {
        await createConsumption(db, {
          ...draft,
          libraryItemId: itemId,
          operationId: operationId.current,
        });
        await clearConsumptionDraft(itemId);
      }
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(`/item/${itemId}`);
      }
    } catch (submissionError) {
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : t("errors.generic"),
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <KeeplyScreen>
      <KeeplyBackButton fallback={`/item/${itemId}`} />
      <View style={styles.form}>
        <Text accessibilityRole="header" style={styles.title}>
          {eventId ? t("item.editConsumption") : t("history.logTitle")}
        </Text>
        <KeeplyField
          label={t("item.consumedOn")}
          onChangeText={(value) => update("consumedOn", value)}
          placeholder="AAAA-MM-DD"
          value={draft.consumedOn}
        />
        <KeeplyField
          label={t("item.comment")}
          multiline
          onChangeText={(value) => update("comment", value)}
          placeholder={t("item.commentPlaceholder")}
          style={styles.multiline}
          value={draft.comment}
        />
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
          label={t("item.privateContext")}
          multiline
          onChangeText={(value) => update("contextPrivate", value)}
          placeholder={t("item.contextPlaceholder")}
          style={styles.multiline}
          value={draft.contextPrivate}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <KeeplyButton disabled={saving || !hydrated} onPress={submit}>
          {eventId ? t("common.save") : t("item.saveConsumption")}
        </KeeplyButton>
      </View>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  title: { ...typography.display, color: colors.ink },
  section: { ...typography.label, color: colors.ink },
  multiline: { minHeight: 120, textAlignVertical: "top" },
  error: { ...typography.body, color: colors.danger },
});
