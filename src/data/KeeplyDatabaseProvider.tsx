import { useCallback, useState, type PropsWithChildren } from "react";
import { SQLiteProvider } from "expo-sqlite";
import { Text } from "react-native";

import { KeeplyButton, KeeplyScreen } from "../components";
import { useTranslation } from "../i18n";
import { initializeDatabase } from "./schema";

export function KeeplyDatabaseProvider({ children }: PropsWithChildren) {
  const { t } = useTranslation();
  const [error, setError] = useState<Error | null>(null);
  const onError = useCallback((failure: Error) => {
    // Expo SQLite calls this handler during its render.
    queueMicrotask(() => setError(failure));
  }, []);

  if (error) {
    return (
      <KeeplyScreen>
        <Text accessibilityRole="alert">
          {t(
            error.message.includes("No modification allowed")
              ? "library.storageBusy"
              : "library.error",
          )}
        </Text>
        <KeeplyButton onPress={() => setError(null)}>
          {t("common.retry")}
        </KeeplyButton>
      </KeeplyScreen>
    );
  }

  return (
    <SQLiteProvider
      databaseName="keeply.db"
      onInit={initializeDatabase}
      onError={onError}
    >
      {children}
    </SQLiteProvider>
  );
}
