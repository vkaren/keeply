import { Stack } from "expo-router";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { KeeplyBackButton } from "../../src/components";
import { KeeplyNavigation } from "../../src/components/KeeplyNavigation";
import { colors, layout, spacing } from "../../src/theme";

export default function AuthLayout() {
  return (
    <SafeAreaView edges={["top"]} style={styles.screen}>
      <SafeAreaView edges={["left", "right"]} style={styles.header}>
        <KeeplyBackButton fallback="/profile" />
      </SafeAreaView>
      <View style={styles.content}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
      <KeeplyNavigation />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { flex: 1 },
  header: {
    alignSelf: "center",
    width: "100%",
    maxWidth: layout.maxContentWidth,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
});
