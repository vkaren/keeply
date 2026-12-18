import { useState } from "react";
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

export default function SignUpScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<"signup" | "resend" | null>(null);

  async function submit(action: "signup" | "resend") {
    if (pending) {
      return;
    }
    const address = email.trim();
    setMessage("");
    if (!address || (action === "signup" && (!password || !confirm))) {
      setError(t("auth.required"));
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setError(t("auth.invalidEmail"));
      return;
    }
    if (action === "signup" && password !== confirm) {
      setError(t("auth.passwordMismatch"));
      return;
    }
    setError("");
    setPending(action);
    try {
      const result =
        action === "signup"
          ? await supabaseAuthRepository.signUp(address, password)
          : await supabaseAuthRepository.resendVerification(address);
      if (result.ok && result.kind === "verification_requested") {
        setMessage(t("auth.verificationRequested", { email: address }));
      } else if (result.ok && result.kind === "signed_in") {
        router.replace("/profile");
      } else if (!result.ok) {
        switch (result.code) {
          case "not_configured":
            setError(t("auth.notConfigured"));
            break;
          case "email_address_not_authorized":
            setError(t("auth.emailNotAuthorized"));
            break;
          case "over_email_send_rate_limit":
            setError(t("auth.emailRateLimit"));
            break;
          default:
            setError(result.message ?? t("errors.generic"));
        }
      }
    } catch {
      setError(t("errors.generic"));
    } finally {
      setPending(null);
    }
  }

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t("auth.signUp")}
      </Text>
      <KeeplyCard>
        <KeeplyField
          accessibilityLabel={t("auth.email")}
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
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        {message ? (
          <Text accessibilityLiveRegion="polite" style={styles.message}>
            {message}
          </Text>
        ) : null}
        <KeeplyButton
          disabled={Boolean(pending)}
          onPress={() => void submit("signup")}
        >
          {t(pending === "signup" ? "common.loading" : "auth.signUp")}
        </KeeplyButton>
        <KeeplyButton
          disabled={Boolean(pending)}
          onPress={() => void submit("resend")}
          variant="secondary"
        >
          {t(
            pending === "resend" ? "common.loading" : "auth.resendVerification",
          )}
        </KeeplyButton>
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
