import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Settings2 } from '../icons';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../brand';
import { Button } from '../components/Button';
import { ScreenStatusBar } from '../components/Screen';
import { Body, Heading } from '../components/Type';
import { CAN_CHANGE_SERVER, getApiUrl } from '../config';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Beside the photo on tablets and phones held sideways, over its lower edge otherwise.
  const beside = width > height && width >= 640;

  return (
    <View className={`flex-1 bg-white ${beside ? 'flex-row' : ''}`}>
      <ScreenStatusBar style="light" />
      <View className="flex-1 overflow-hidden bg-brand-tint" aria-hidden>
        <Image source={require('../../assets/welcome.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ left: '46%', top: '40%' }} accessibilityIgnoresInvertColors />
      </View>
      <ScrollView
        className={beside ? 'flex-1' : '-mt-9 rounded-t-[36px] bg-white'}
        style={{ borderCurve: 'continuous', ...(!beside && { flexGrow: 0, flexShrink: 0 }) }}
        contentContainerStyle={{ width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingTop: beside ? 24 + insets.top : 28, paddingBottom: Math.max(insets.bottom, 16) + 8, ...(beside && { flexGrow: 1, justifyContent: 'center' }) }}
        bounces={false}
      >
        <Image source={brand.logo} style={{ height: 76, width: 76 * brand.logoShape }} contentFit="contain" accessibilityLabel={brand.name} />
        <Heading className="mt-5 text-[34px] leading-[39px] tracking-[-1px]">Tennis for the whole family</Heading>
        <Body muted className="mb-7 mt-2.5">Your players, memberships and club details in one place.</Body>
        <View className="gap-3">
          <Button title="Create account" onPress={() => router.push('/register')} />
          <Button title="Log in" kind="soft" onPress={() => router.push('/login')} />
          {CAN_CHANGE_SERVER && <Button title={getApiUrl() ? 'Test version: change server' : 'Test version: enter server address'} kind="plain" small icon={Settings2} onPress={() => router.push('/server')} />}
        </View>
      </ScrollView>
    </View>
  );
}
