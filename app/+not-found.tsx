import { Link } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function NotFoundScreen() {
  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']}>
      <Text accessibilityRole="header" style={styles.title}>
        Esta página no existe.
      </Text>
      <Link href="/" style={styles.link}>
        Volver al inicio
      </Link>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#17241E',
  },
  link: {
    fontSize: 17,
    color: '#205C3B',
    textDecorationLine: 'underline',
    padding: 12,
  },
});
