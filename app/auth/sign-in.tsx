import { useRef, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Link, useRouter } from "expo-router";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyField,
  KeeplyScreen,
} from "../../src/components";
import { supabaseAuthRepository } from "../../src/auth";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function SignInScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const inFlight = useRef(false);
  const [pending, setPending] = useState(false);

  function submit() {
    if (inFlight.current) {
      return;
    }
    if (!email || !password) {
      return setError(t("auth.required"));
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return setError(t("auth.invalidEmail"));
    }

    inFlight.current = true;
    setPending(true);
    setMessage("");
    void supabaseAuthRepository
      .signIn(email, password)
      .then((result) => {
        setError("");
        if (!result.ok) {
          setError(result.message ?? t("errors.generic"));
        } else if (result.kind === "signed_in") {
          setMessage("");
          router.replace("/");
        } else {
          setMessage(t("auth.notConfigured"));
        }
      })
      .catch(() => {
        setError(t("errors.generic"));
      })
      .finally(() => {
        inFlight.current = false;
        setPending(false);
      });
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("auth.signIn")}
      </Text>
      <KeeplyCard>
        <KeeplyField
          autoCapitalize="none"
          keyboardType="email-address"
          label={t("auth.email")}
          onChangeText={setEmail}
          value={email}
        />
        <KeeplyField
          label={t("auth.password")}
          onChangeText={setPassword}
          secureTextEntry
          value={password}
        />
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <KeeplyButton disabled={pending} onPress={submit}>
          {t("auth.signIn")}
        </KeeplyButton>
        <Link href="/auth/forgot-password" style={styles.link}>
          {t("auth.forgotPassword")}
        </Link>
        <Link href="/auth/sign-up" style={styles.link}>
          {t("auth.signUp")}
        </Link>
        <KeeplyButton onPress={() => router.replace("/")} variant="secondary">
          {t("auth.continueGuest")}
        </KeeplyButton>
      </KeeplyCard>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: { ...typography.display, color: colors.ink },
  error: { ...typography.body, color: colors.danger },
  message: { ...typography.body, color: colors.ink },
  link: {
    ...typography.label,
    color: colors.ink,
    textAlign: "center",
    padding: spacing.sm,
  },
});
