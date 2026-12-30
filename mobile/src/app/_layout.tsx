import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Problem } from '../components/Screen';
import { ToastProvider } from '../components/Toast';
import { SessionProvider, useSession } from '../lib/session';
import { color } from '../theme';

void SplashScreen.preventAutoHideAsync();

export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'ArchivoWide-Bold': require('../../assets/fonts/ArchivoWide-Bold.ttf'),
    'ArchivoWide-SemiBold': require('../../assets/fonts/ArchivoWide-SemiBold.ttf'),
  });

  return (
    <SafeAreaProvider>
      <SessionProvider>
        <ToastProvider><Screens fontsReady={fontsLoaded || !!fontError} /></ToastProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}

function Screens({ fontsReady }: { fontsReady: boolean }) {
  const { status, user, retry, logOut } = useSession();
  const ready = fontsReady && status !== 'starting';

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: color.court }} />;

  if (status === 'offline') {
    return (
      <>
        <StatusBar style="dark" />
        <Problem message="We cannot reach the club right now. Check your internet connection and try again." retry={retry}>
          <Button kind="plain" title="Log out" onPress={logOut} />
        </Problem>
      </>
    );
  }

  const parent = user?.role === 'parent' ? user : null;
  // Where someone lands when the screen they were on is not theirs, for example after logging in or out.
  const first = !user ? 'welcome' : user.role === 'player' ? 'player' : user.terms_accepted ? '(tabs)' : 'accept-terms';

  return (
    <Stack
      screenOptions={{
        title: '',
        headerTintColor: color.courtDeep,
        headerStyle: { backgroundColor: color.bg },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: color.bg },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />

      <Stack.Protected guard={!user} redirectTo={first}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="register" />
        <Stack.Screen name="verify" />
        <Stack.Screen name="login" />
        <Stack.Screen name="forgot" />
        <Stack.Screen name="reset" />
      </Stack.Protected>

      <Stack.Protected guard={!!parent && !parent.terms_accepted} redirectTo={first}>
        <Stack.Screen name="accept-terms" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!!parent?.terms_accepted} redirectTo={first}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="child/new" />
        <Stack.Screen name="child/[id]/index" options={{ headerTransparent: true, headerStyle: { backgroundColor: 'transparent' }, headerTintColor: color.white }} />
        <Stack.Screen name="child/[id]/edit" />
        <Stack.Screen name="child/[id]/login" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="profile/email" />
        <Stack.Screen name="profile/password" />
      </Stack.Protected>

      <Stack.Protected guard={user?.role === 'player'} redirectTo={first}>
        <Stack.Screen name="player" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Screen name="page/[slug]" />
    </Stack>
  );
}
