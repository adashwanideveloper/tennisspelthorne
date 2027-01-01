import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Settings2 } from '../icons';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../brand';
import { Button } from '../components/Button';
import { Body, Heading } from '../components/Type';
import { CAN_CHANGE_SERVER, getApiUrl } from '../config';

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Beside the photo on tablets and phones held sideways, over its lower edge otherwise.
  const beside = width > height && width >= 640;

  return (
    <View className={`flex-1 bg-white ${beside ? 'flex-row' : ''}`}>
      <View className="flex-1 overflow-hidden bg-brand-tint" aria-hidden>
        <Image source={require('../../assets/welcome.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ left: '55%', top: '42%' }} accessibilityIgnoresInvertColors />
      </View>
      <ScrollView
        className={beside ? 'flex-1' : '-mt-9 rounded-t-[30px] bg-white'}
        style={{ borderCurve: 'continuous', ...(!beside && { flexGrow: 0, flexShrink: 0 }) }}
        contentContainerStyle={{ width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingTop: beside ? 24 + insets.top : 28, paddingBottom: Math.max(insets.bottom, 16) + 8, ...(beside && { flexGrow: 1, justifyContent: 'center' }) }}
        bounces={false}
      >
        <Image source={brand.logo} style={{ height: 68, width: 68 * brand.logoShape }} contentFit="contain" accessibilityLabel={brand.name} />
        <Heading className="mt-4 text-[30px] leading-[35px] tracking-[-0.9px]">Tennis for the whole family</Heading>
        <Body muted className="mb-5 mt-2">Your players, memberships and club details in one place.</Body>
        <View className="gap-2.5">
          <Button title="Create account" onPress={() => router.push('/register')} />
          <Button title="Log in" kind="soft" onPress={() => router.push('/login')} />
          {CAN_CHANGE_SERVER && <Button title={getApiUrl() ? 'Test version: change server' : 'Test version: enter server address'} kind="plain" small icon={Settings2} onPress={() => router.push('/server')} />}
        </View>
      </ScrollView>
    </View>
  );
}
