import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { I18nProvider, useTranslation } from "../src/i18n";
import { KeeplyDatabaseProvider } from "../src/data";

export default function RootLayout() {
  return (
    <KeeplyDatabaseProvider>
      <I18nProvider>
        <RootNavigator />
      </I18nProvider>
    </KeeplyDatabaseProvider>
  );
}

function RootNavigator() {
  const { t } = useTranslation();

  return (
    <>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="+not-found"
          options={{ title: t("errors.notFoundTitle") }}
        />
      </Stack>
    </>
  );
}
