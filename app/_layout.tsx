import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { I18nProvider, useTranslation } from '../src/i18n';

export default function RootLayout() {
  return (
    <I18nProvider>
      <RootNavigator />
    </I18nProvider>
  );
}

function RootNavigator() {
  const { t } = useTranslation();

  return (
    <>
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="index" options={{ title: t('common.appName') }} />
        <Stack.Screen
          name="+not-found"
          options={{ title: t('errors.notFoundTitle') }}
        />
      </Stack>
    </>
  );
}
