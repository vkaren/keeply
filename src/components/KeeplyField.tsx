import type { TextInputProps } from "react-native";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { colors, spacing, typography } from "../theme";

type KeeplyFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

export function KeeplyField({
  label,
  error,
  style,
  ...props
}: KeeplyFieldProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
        placeholderTextColor={props.placeholderTextColor ?? colors.muted}
        style={[styles.input, style, error && styles.errorInput]}
      />
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typography.label, color: colors.ink },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    backgroundColor: colors.surface,
    color: colors.ink,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...typography.body,
  },
  errorInput: { borderColor: colors.danger },
  error: { ...typography.caption, color: colors.danger },
});
