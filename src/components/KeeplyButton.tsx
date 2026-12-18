import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type TextStyle,
} from "react-native";

import { colors, radii, spacing, typography } from "../theme";

type KeeplyButtonProps = Omit<PressableProps, "children" | "style"> & {
  children: ReactNode;
  variant?: "primary" | "secondary";
  style?: PressableProps["style"];
  textStyle?: TextStyle;
};

export function KeeplyButton({
  children,
  variant = "primary",
  style,
  textStyle,
  ...props
}: KeeplyButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole={props.accessibilityRole ?? "button"}
      accessibilityState={{
        ...props.accessibilityState,
        disabled: Boolean(props.disabled),
      }}
      style={(state) => [
        styles.base,
        variant === "primary" ? styles.primary : styles.secondary,
        typeof style === "function" ? style(state) : style,
        state.pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.label,
          variant === "primary" ? styles.primaryLabel : styles.secondaryLabel,
          textStyle,
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: colors.accentStrong,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.98 }],
  },
  label: {
    ...typography.label,
  },
  primaryLabel: {
    color: colors.white,
  },
  secondaryLabel: {
    color: colors.ink,
  },
});
