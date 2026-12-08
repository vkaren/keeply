import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { Link } from "expo-router";

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyField,
  KeeplyScreen,
} from "../../src/components";
import { supabaseAuthRepository } from "../../src/auth";
import { useTranslation } from "../../src/i18n";
import { colors, spacing, typography } from "../../src/theme";

export default function SignUpScreen() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function submit() {
    if (!email || !password || !confirm) return setError(t("auth.required"));
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError(t("auth.invalidEmail"));
    if (password !== confirm) return setError(t("auth.passwordMismatch"));
    void supabaseAuthRepository.signUp(email, password).then((result) => {
      setError("");
      if (result.ok && result.kind === "verification_sent") {
        setMessage(t("auth.verificationSent"));
      } else if (!result.ok) {
        setError(result.message ?? t("errors.generic"));
      }
    });
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("auth.signUp")}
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
        <KeeplyField
          label={t("auth.confirmPassword")}
          onChangeText={setConfirm}
          secureTextEntry
          value={confirm}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <KeeplyButton onPress={submit}>{t("auth.signUp")}</KeeplyButton>
        <Link href="/auth/sign-in" style={styles.link}>
          {t("auth.signIn")}
        </Link>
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
