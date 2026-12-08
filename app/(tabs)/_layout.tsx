import { Tabs } from "expo-router";
import { Text } from "react-native";

import { useTranslation } from "../../src/i18n";
import { colors, typography } from "../../src/theme";

const icons = {
  library: "▦",
  search: "⌕",
  history: "↺",
  profile: "◎",
  feed: "◌",
} as const;

export default function TabLayout() {
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: typography.caption,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          height: 78,
          paddingTop: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("navigation.library"),
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 24 }}>{icons.library}</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: t("navigation.search"),
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 26 }}>{icons.search}</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t("navigation.history"),
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 24 }}>{icons.history}</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("navigation.profile"),
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 24 }}>{icons.profile}</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="feed"
        options={{
          title: t("social.feed"),
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 24 }}>{icons.feed}</Text>
          ),
        }}
      />
    </Tabs>
  );
}
