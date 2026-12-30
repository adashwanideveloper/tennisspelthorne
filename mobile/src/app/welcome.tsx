import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { CourtScene } from '../components/Court';
import { ScreenStatusBar } from '../components/Screen';
import { Body, Heading } from '../components/Type';
import { color, contentWidth, font } from '../theme';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.page}>
      <ScreenStatusBar style="light" />
      <View style={styles.scene}><CourtScene /></View>
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 20) + 6 }]}>
        <View style={styles.inner}>
          <Text style={styles.club}>Spelthorne Community Tennis</Text>
          <Heading style={styles.title}>Tennis for the whole family</Heading>
          <Body muted style={styles.text}>Set up your account, add your children and keep everything in one place.</Body>
          <Button title="Create account" kind="ball" onPress={() => router.push('/register')} />
          <Button title="Log in" kind="plain" onPress={() => router.push('/login')} style={styles.second} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.white },
  // Runs a little under the sheet, so its rounded corners show the court.
  scene: { flex: 1, marginBottom: -28 },
  sheet: { backgroundColor: color.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 30 },
  inner: { width: '100%', maxWidth: contentWidth, alignSelf: 'center' },
  club: { fontFamily: font.label, fontSize: 15, color: color.courtDeep },
  title: { fontSize: 35, lineHeight: 39, marginTop: 9, marginBottom: 12 },
  text: { marginBottom: 24 },
  second: { marginTop: 4 },
});
