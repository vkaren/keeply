import { useEffect, useRef, useState } from "react";
import { useLinkingURL } from "expo-linking";
import { Link } from "expo-router";
import { Platform, StyleSheet, Text } from "react-native";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyField,
  KeeplyScreen,
} from "../components";
import { useTranslation, type TranslationKey } from "../i18n";
import { supabase } from "../lib/supabase";
import { colors, typography } from "../theme";
import { readEmailLink, type EmailLinkMode } from "./email-link";

type LinkResult =
  { ok: true; userId: string } | { ok: false; message: TranslationKey };

async function acceptLink(
  url: string | null,
  mode: EmailLinkMode,
): Promise<LinkResult> {
  if (!supabase) {
    return { ok: false, message: "auth.notConfigured" };
  }
  if (!url) {
    return { ok: false, message: "auth.invalidEmailLink" };
  }
  try {
    const params = readEmailLink(url);
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    if (
      params.has("error") ||
      params.has("error_code") ||
      params.get("type") !== mode ||
      !access_token ||
      !refresh_token
    ) {
      return { ok: false, message: "auth.invalidEmailLink" };
    }
    const { data, error } = await supabase.auth.setSession({
      access_token,
      refresh_token,
    });
    if (!error && data.session) {
      return { ok: true, userId: data.session.user.id };
    }
    return { ok: false, message: "auth.invalidEmailLink" };
  } catch {
    return { ok: false, message: "errors.generic" };
  }
}

export function EmailLinkScreen({ mode }: { mode: EmailLinkMode }) {
  const { t } = useTranslation();
  const nativeURL = useLinkingURL();
  const [webURL] = useState(() =>
    Platform.OS === "web" && typeof window !== "undefined"
      ? window.location.href
      : null,
  );
  const url = webURL ?? nativeURL;
  const attempt = useRef<{
    url: string | null;
    result: Promise<LinkResult>;
  } | null>(null);
  const [link, setLink] = useState<LinkResult | null>(null);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (attempt.current?.url !== url || attempt.current === null) {
      setLink(null);
      setSaved(false);
      setError("");
      setPassword("");
      setConfirmation("");
      if (webURL && window.location.href === webURL) {
        window.history.replaceState(
          window.history.state,
          "",
          window.location.pathname,
        );
      }
      attempt.current = { url, result: acceptLink(url, mode) };
    }

    let active = true;
    void attempt.current.result.then((result) => {
      if (active) {
        setLink(result);
      }
    });
    return () => {
      active = false;
    };
  }, [mode, url, webURL]);

  async function savePassword() {
    if (!supabase || !link?.ok || saving) {
      return;
    }
    if (!password || !confirmation) {
      setError(t("auth.required"));
      return;
    }
    if (password !== confirmation) {
      setError(t("auth.passwordMismatch"));
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user.id !== link.userId) {
        setLink({ ok: false, message: "auth.invalidEmailLink" });
        return;
      }
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setPassword("");
      setConfirmation("");
      setSaved(true);
    } catch {
      setError(t("errors.generic"));
    } finally {
      setSaving(false);
    }
  }

  const recovery = mode === "recovery";

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t(recovery ? "auth.changePassword" : "auth.confirmEmail")}
      </Text>
      <KeeplyCard>
        {!link ? (
          <Text style={styles.body}>{t("common.loading")}</Text>
        ) : !link.ok ? (
          <>
            <Text accessibilityRole="alert" style={styles.error}>
              {t(link.message)}
            </Text>
            <Link
              href={recovery ? "/auth/forgot-password" : "/auth/sign-up"}
              style={styles.link}
            >
              {t(recovery ? "auth.sendReset" : "auth.signUp")}
            </Link>
            <Link href="/auth/sign-in" style={styles.link}>
              {t("auth.signIn")}
            </Link>
          </>
        ) : !recovery || saved ? (
          <>
            <Text style={styles.body}>
              {t(recovery ? "auth.passwordUpdated" : "auth.emailConfirmed")}
            </Text>
            <Link href="/profile" replace style={styles.link}>
              {t("navigation.profile")}
            </Link>
          </>
        ) : (
          <>
            <KeeplyField
              accessibilityLabel={t("auth.newPassword")}
              autoComplete="new-password"
              label={t("auth.newPassword")}
              onChangeText={setPassword}
              secureTextEntry
              value={password}
            />
            <KeeplyField
              accessibilityLabel={t("auth.confirmPassword")}
              autoComplete="new-password"
              label={t("auth.confirmPassword")}
              onChangeText={setConfirmation}
              secureTextEntry
              value={confirmation}
            />
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
            <KeeplyButton disabled={saving} onPress={() => void savePassword()}>
              {t(saving ? "common.loading" : "auth.changePassword")}
            </KeeplyButton>
          </>
        )}
      </KeeplyCard>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  body: { ...typography.body, color: colors.ink },
  error: { ...typography.body, color: colors.danger },
  link: { ...typography.label, color: colors.ink },
});
