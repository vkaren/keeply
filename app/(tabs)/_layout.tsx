import { useEffect } from "react";
import { Tabs } from "expo-router";
import { Platform, Text } from "react-native";

import { useTranslation } from "../../src/i18n";
import { KeeplyDatabaseProvider } from "../../src/data";
import { getLegacyEmailLinkRedirect } from "../../src/auth/email-link";
import { colors, typography } from "../../src/theme";

const icons = {
  home: "⌂",
  history: "◷",
  add: "+",
  activity: "♧",
  profile: "○",
} as const;

const itemScreenOptions = {
  tabBarButton: () => null,
  tabBarItemStyle: { display: "none" as const },
};

export default function TabLayout() {
  const redirect =
    Platform.OS === "web" && typeof window !== "undefined"
      ? getLegacyEmailLinkRedirect(window.location.href)
      : null;
  useEffect(() => {
    if (redirect) {
      window.location.replace(redirect);
    }
  }, [redirect]);

  if (redirect) {
    return null;
  }
  return (
    <KeeplyDatabaseProvider>
      <TabNavigator />
    </KeeplyDatabaseProvider>
  );
}

function TabNavigator() {
  const { t } = useTranslation();

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: typography.caption,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          height: 82,
          paddingTop: 7,
          paddingBottom: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("navigation.home"),
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 24 }}>{icons.home}</Text>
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
        name="add"
        options={{
          title: "Add",
          tabBarIcon: ({ color }) => (
            <Text
              style={{ color: colors.accent, fontSize: 28, fontWeight: "800" }}
            >
              {icons.add}
            </Text>
          ),
        }}
      />
      <Tabs.Screen
        name="feed"
        options={{
          title: "Activity",
          tabBarIcon: ({ color }) => (
            <Text style={{ color, fontSize: 24 }}>{icons.activity}</Text>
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
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="item/[id]/index" options={itemScreenOptions} />
      <Tabs.Screen name="item/form" options={itemScreenOptions} />
      <Tabs.Screen name="item/[id]/consume" options={itemScreenOptions} />
      <Tabs.Screen name="catalog/preview" options={itemScreenOptions} />
    </Tabs>
  );
}
