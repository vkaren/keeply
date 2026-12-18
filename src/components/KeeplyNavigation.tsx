import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, type ColorValue } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTranslation } from "../i18n";
import { colors, spacing, typography } from "../theme";

export const mainTabs = [
  { name: "index", href: "/", label: "navigation.home", icon: "⌂" },
  { name: "history", href: "/history", label: "navigation.history", icon: "◷" },
  { name: "add", href: "/add", label: "navigation.add", icon: "+" },
  { name: "feed", href: "/feed", label: "navigation.activity", icon: "♧" },
  { name: "profile", href: "/profile", label: "navigation.profile", icon: "○" },
] as const;

export const navigationBarStyle = {
  backgroundColor: colors.surface,
  borderTopColor: colors.line,
  height: 82,
  paddingTop: 7,
  paddingBottom: 8,
};

export function KeeplyTabIcon({
  tab,
  color,
}: {
  tab: (typeof mainTabs)[number];
  color: ColorValue | null;
}) {
  return (
    <Text
      style={[
        styles.icon,
        { color: color ?? colors.muted },
        tab.name === "add" && styles.add,
      ]}
    >
      {tab.icon}
    </Text>
  );
}

export function KeeplyNavigation() {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={styles.bar}>
      {mainTabs.map((tab) => (
        <Link asChild href={tab.href} key={tab.name} replace>
          <Pressable
            accessibilityLabel={t(tab.label)}
            accessibilityRole="link"
            style={styles.tab}
          >
            <KeeplyTabIcon tab={tab} color={colors.muted} />
            <Text style={styles.label}>{t(tab.label)}</Text>
          </Pressable>
        </Link>
      ))}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: {
    ...navigationBarStyle,
    height: undefined,
    minHeight: navigationBarStyle.height,
    borderTopWidth: 1,
    flexDirection: "row",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  label: { ...typography.caption, color: colors.muted, textAlign: "center" },
  icon: { fontSize: 24 },
  add: { color: colors.accent, fontSize: 28, fontWeight: "800" },
});
