import { StyleSheet, Text, View } from 'react-native';

import {
  KeeplyButton,
  KeeplyCard,
  KeeplyScreen,
  KeeplyStamp,
} from '../src/components';
import { useTranslation } from '../src/i18n';
import { colors, spacing, typography } from '../src/theme';

export default function HomeScreen() {
  const { t } = useTranslation();

  return (
    <KeeplyScreen>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>{t('home.eyebrow')}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {t('home.title')}
        </Text>
        <Text style={styles.description}>
          {t('home.description')}
        </Text>
        <KeeplyButton>{t('home.addToLibrary')}</KeeplyButton>
      </View>
      <KeeplyCard>
        <View style={styles.cardHeader}>
          <View style={styles.cardCopy}>
            <Text style={styles.eyebrow}>{t('home.recentActivity')}</Text>
            <Text style={styles.cardTitle}>{t('home.returnToStory')}</Text>
          </View>
          <KeeplyStamp count={3} label={t('item.consumedCount', { count: 3 })} />
        </View>
        <Text style={styles.cardCaption}>
          {t('home.lastConsumed', {
            time: t('history.monthsAgo', { count: 2 }).toLowerCase(),
          })}
        </Text>
      </KeeplyCard>
    </KeeplyScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.xxl,
  },
  eyebrow: {
    ...typography.label,
    color: colors.accent,
  },
  title: {
    ...typography.display,
    color: colors.ink,
  },
  description: {
    ...typography.body,
    color: colors.muted,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  cardCopy: {
    flex: 1,
    gap: spacing.sm,
  },
  cardTitle: {
    ...typography.heading,
    color: colors.ink,
  },
  cardCaption: {
    ...typography.caption,
    color: colors.muted,
  },
});
