import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../brand';
import { Button } from '../components/Button';
import { ScreenStatusBar } from '../components/Screen';
import { Body } from '../components/Type';
import { CAN_CHANGE_SERVER, getApiUrl } from '../config';
import { color } from '../theme';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Beside the photo on tablets and phones held sideways, under it otherwise.
  const beside = width > height && width >= 640;

  return (
    <View style={[styles.page, beside && styles.row]}>
      <ScreenStatusBar style="light" />
      <View style={styles.half} aria-hidden>
        <Image source={require('../../assets/welcome.jpg')} style={styles.photo} resizeMode="cover" accessibilityIgnoresInvertColors />
      </View>
      <ScrollView style={beside ? styles.half : styles.panel} contentContainerStyle={[styles.content, beside && styles.centre, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]} bounces={false}>
        <Image source={brand.logo} style={{ height: 92, width: 92 * brand.logoShape }} resizeMode="contain" accessibilityLabel={brand.name} />
        <Body muted style={styles.text}>Your family's players, memberships and club details in one place.</Body>
        <View style={styles.buttons}>
          <Button title="Create account" onPress={() => router.push('/register')} />
          <Button title="Log in" kind="outline" onPress={() => router.push('/login')} />
          {CAN_CHANGE_SERVER && <Button title={getApiUrl() ? 'Test version: change server' : 'Test version: enter server address'} kind="plain" small onPress={() => router.push('/server')} />}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.white },
  row: { flexDirection: 'row' },
  half: { flex: 1, overflow: 'hidden' },
  photo: { position: 'absolute', width: '100%', height: '100%' },
  panel: { flexGrow: 0, flexShrink: 0 },
  content: { width: '100%', maxWidth: 400, alignSelf: 'center', alignItems: 'center', paddingHorizontal: 24, paddingTop: 24 },
  centre: { flexGrow: 1, justifyContent: 'center' },
  text: { marginTop: 14, marginBottom: 22, textAlign: 'center', maxWidth: 300 },
  buttons: { gap: 10, alignSelf: 'stretch' },
});
