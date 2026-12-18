import { useRouter, type Href } from "expo-router";
import { StyleSheet } from "react-native";

import { useTranslation } from "../i18n";
import { KeeplyButton } from "./KeeplyButton";

export function KeeplyBackButton({
  fallback = "/(tabs)",
}: {
  fallback?: Href;
}) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <KeeplyButton
      onPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace(fallback);
        }
      }}
      style={styles.button}
      variant="secondary"
    >
      {t("common.back")}
    </KeeplyButton>
  );
}

const styles = StyleSheet.create({ button: { alignSelf: "flex-start" } });
