import { Link } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { KeeplyButton, KeeplyScreen } from '../src/components';
import { useTranslation } from '../src/i18n';
import { colors, spacing, typography } from '../src/theme';

export default function NotFoundScreen() {
  const { t } = useTranslation();

  return (
    <KeeplyScreen>
      <Text accessibilityRole="header" style={styles.title}>
        {t('errors.notFoundTitle')}
      </Text>
      <Link href="/" asChild>
        <KeeplyButton variant="secondary">{t('errors.goHome')}</KeeplyButton>
      </Link>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  title: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    ...typography.heading,
    color: colors.ink,
    paddingVertical: spacing.xxl,
  },
});
