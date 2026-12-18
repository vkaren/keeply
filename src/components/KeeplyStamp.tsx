import { StyleSheet, Text, View } from "react-native";

import { colors, radii, spacing, typography } from "../theme";

type KeeplyStampProps = {
  count: number;
  label?: string;
  compact?: boolean;
};

export function KeeplyStamp({
  count,
  label = "repetitions",
  compact = false,
}: KeeplyStampProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${count} ${label}`}
      style={[styles.container, compact && styles.compactContainer]}
    >
      <View style={[styles.badge, compact && styles.compactBadge]}>
        <Text style={styles.symbol}>✦</Text>
        <Text style={[styles.count, compact && styles.compactCount]}>
          {count}
        </Text>
      </View>
      {!compact ? <Text style={styles.label}>{label}</Text> : null}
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
  compactContainer: { position: "absolute", right: 6, top: 6, zIndex: 2 },
  compactBadge: {
    width: 38,
    height: 38,
    borderWidth: 1.5,
    backgroundColor: colors.yellowSoft,
  },
  symbol: {
    color: colors.accentStrong,
    fontSize: 15,
    lineHeight: 17,
  },
  count: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: "800",
    lineHeight: 26,
  },
  compactCount: { fontSize: 16, lineHeight: 18 },
  label: {
    ...typography.caption,
    color: colors.muted,
  },
});
