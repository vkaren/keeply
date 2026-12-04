import { StyleSheet, Text, View } from "react-native";

import { colors, radii, spacing, typography } from "../theme";

type KeeplyStampProps = {
  count: number;
  label?: string;
};

export function KeeplyStamp({
  count,
  label = "repeticiones",
}: KeeplyStampProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${count} ${label}`}
      style={styles.container}
    >
      <View style={styles.badge}>
        <Text style={styles.symbol}>✦</Text>
        <Text style={styles.count}>{count}</Text>
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: spacing.xs,
  },
  badge: {
    width: 64,
    height: 64,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accentSoft,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  symbol: {
    color: colors.accent,
    fontSize: 15,
    lineHeight: 17,
  },
  count: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 26,
  },
  label: {
    ...typography.caption,
    color: colors.muted,
  },
});
