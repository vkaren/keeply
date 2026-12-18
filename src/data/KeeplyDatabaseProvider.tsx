import {
  useCallback,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { SQLiteProvider } from "expo-sqlite";
import { Text } from "react-native";

import { KeeplyButton, KeeplyScreen } from "../components";
import { useTranslation } from "../i18n";
import { initializeDatabase } from "./schema";
import { supabase } from "../lib/supabase";

export function KeeplyDatabaseProvider({ children }: PropsWithChildren) {
  const { t } = useTranslation();
  const [error, setError] = useState<Error | null>(null);
  const [retry, setRetry] = useState(0);
  const [account, setAccount] = useState<string | null | undefined>(
    supabase ? undefined : null,
  );
  useEffect(() => {
    if (!supabase) {
      return;
    }
    let active = true;
    let revision = 0;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      revision += 1;
      if (active) {
        setError(null);
        setAccount(session?.user.id ?? null);
      }
    });
    const initialRevision = revision;
    void supabase.auth
      .getSession()
      .then(({ data: session, error: failure }) => {
        if (active && revision === initialRevision) {
          if (failure) {
            setError(failure);
          } else {
            setAccount(session.session?.user.id ?? null);
          }
        }
      })
      .catch((failure: Error) => {
        if (active) {
          setError(failure);
        }
      });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [retry]);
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
        <KeeplyButton
          onPress={() => {
            setError(null);
            setRetry((value) => value + 1);
          }}
        >
          {t("common.retry")}
        </KeeplyButton>
      </KeeplyScreen>
    );
  }

  if (account === undefined) {
    return (
      <KeeplyScreen>
        <Text>{t("common.loading")}</Text>
      </KeeplyScreen>
    );
  }

  const databaseName = account ? `keeply-account-${account}.db` : "keeply.db";

  return (
    <SQLiteProvider
      key={databaseName}
      databaseName={databaseName}
      onInit={initializeDatabase}
      onError={onError}
    >
      {children}
    </SQLiteProvider>
  );
}
