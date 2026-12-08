import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyField,
  KeeplyScreen,
} from "../../src/components";
import { createList, listMyLists, type SocialList } from "../../src/social";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function ListsScreen() {
  const { t } = useTranslation();
  const [lists, setLists] = useState<SocialList[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  async function load() {
    try {
      setLists(await listMyLists());
    } catch {
      setLists([]);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function save() {
    if (!title.trim()) {
      return;
    }
    await createList({ title, description, visibility: "private" });
    setTitle("");
    setDescription("");
    await load();
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("social.lists")}
      </Text>
      <KeeplyField
        label={t("social.listTitle")}
        onChangeText={setTitle}
        value={title}
      />
      <KeeplyField
        label={t("social.listDescription")}
        onChangeText={setDescription}
        value={description}
      />
      <KeeplyButton onPress={() => void save()}>
        {t("social.newList")}
      </KeeplyButton>
      {lists.map((list) => (
        <KeeplyCard key={list.id}>
          <Text style={styles.cardTitle}>{list.title}</Text>
          <Text style={styles.body}>{list.description}</Text>
          <Text style={styles.caption}>{list.visibility}</Text>
        </KeeplyCard>
      ))}
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  cardTitle: { ...typography.heading, color: colors.ink },
  body: { ...typography.body, color: colors.muted },
  caption: { ...typography.caption, color: colors.accent },
  list: { gap: spacing.md },
});
