import { useEffect } from "react";
import { Tabs } from "expo-router";
import { Platform } from "react-native";

import { useTranslation } from "../../src/i18n";
import { KeeplyDatabaseProvider } from "../../src/data";
import { getLegacyEmailLinkRedirect } from "../../src/auth/email-link";
import {
  KeeplyTabIcon,
  mainTabs,
  navigationBarStyle,
} from "../../src/components/KeeplyNavigation";
import { colors, typography } from "../../src/theme";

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
        tabBarStyle: navigationBarStyle,
      }}
    >
      {mainTabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: t(tab.label),
            tabBarIcon: ({ color }) => (
              <KeeplyTabIcon tab={tab} color={color} />
            ),
          }}
        />
      ))}
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="item/[id]/index" options={itemScreenOptions} />
      <Tabs.Screen name="item/form" options={itemScreenOptions} />
      <Tabs.Screen name="item/[id]/consume" options={itemScreenOptions} />
      <Tabs.Screen name="catalog/preview" options={itemScreenOptions} />
    </Tabs>
  );
}
