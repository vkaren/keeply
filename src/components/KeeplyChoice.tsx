import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radii, spacing, typography } from "../theme";

type KeeplyChoiceProps<T extends string> = {
  label: string;
  value: T;
  selected: boolean;
  onPress: (value: T) => void;
};

export function KeeplyChoice<T extends string>({
  label,
  value,
  selected,
  onPress,
}: KeeplyChoiceProps<T>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onPress(value)}
      style={[styles.choice, selected && styles.selected]}
    >
      <Text style={[styles.label, selected && styles.selectedLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

type KeeplyChoiceRowProps = {
  children: ReactNode;
};

export function KeeplyChoiceRow({ children }: KeeplyChoiceRowProps) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  choice: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: "center",
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.ink,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.greenSoft, borderColor: colors.ink },
  label: { ...typography.caption, color: colors.ink },
  selectedLabel: { color: colors.ink },
});
