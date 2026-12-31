import '../global.css';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { View } from 'react-native';
import { HeroUINativeProvider } from 'heroui-native/provider';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';
import { Button } from '../components/Button';
import { Problem } from '../components/Screen';
import { CAN_CHANGE_SERVER } from '../config';
import { SessionProvider, useSession } from '../lib/session';
import { usePush } from '../lib/push';
import { color } from '../theme';

void SplashScreen.preventAutoHideAsync();
// One light design, also on phones set to dark mode.
Uniwind.setTheme('light');

export const unstable_settings = { anchor: 'index' };

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <HeroUINativeProvider config={{ devInfo: { stylingPrinciples: false } }}>
          <SessionProvider><Screens /></SessionProvider>
        </HeroUINativeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const { status, user, retry, logOut } = useSession();
  const [fontsLoaded, fontError] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold });
  usePush();
  // Without the typeface the app still works, with the phone's own font.
  const ready = status !== 'starting' && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: color.white }} />;

  if (status === 'offline') {
    return (
      <>
        <StatusBar style="dark" />
        <Problem message="We cannot reach the club right now. Check your internet connection and try again." retry={retry}>
          <Button kind="plain" title="Log out" onPress={logOut} className="mt-2" />
        </Problem>
      </>
    );
  }

  const parent = user?.role === 'parent' ? user : null;
  // Where someone lands when the screen they were on is not theirs, for example after logging in or out.
  const first = !user ? 'welcome' : user.role === 'player' ? 'player' : user.role === 'coach' ? '(coach)' : user.terms_accepted ? '(tabs)' : 'accept-terms';

  return (
    <Stack
      screenOptions={{
        title: '',
        statusBarStyle: 'dark',
        headerTintColor: color.ink,
        headerStyle: { backgroundColor: color.white },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: color.white },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />

      <Stack.Protected guard={!user} redirectTo={first}>
        <Stack.Screen name="welcome" options={{ headerShown: false, statusBarStyle: 'light' }} />
        <Stack.Screen name="register" />
        <Stack.Screen name="verify" />
        <Stack.Screen name="login" />
        <Stack.Screen name="login-code" />
        <Stack.Screen name="enter-code" />
        <Stack.Screen name="forgot" />
        <Stack.Screen name="reset" />
      </Stack.Protected>

      <Stack.Protected guard={!!parent && !parent.terms_accepted} redirectTo={first}>
        <Stack.Screen name="accept-terms" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!!parent?.terms_accepted} redirectTo={first}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="child/new" />
        <Stack.Screen name="child/[id]/index" />
        <Stack.Screen name="child/[id]/edit" />
        <Stack.Screen name="child/[id]/login" />
        <Stack.Screen name="child/[id]/result" />
        <Stack.Screen name="child/[id]/membership" />
        <Stack.Screen name="payments" />
        <Stack.Screen name="payment/[id]" />
        <Stack.Screen name="session/[id]" />
        <Stack.Screen name="booking/[id]/move" />
        <Stack.Screen name="notices" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="profile/email" />
        <Stack.Screen name="profile/delete" />
      </Stack.Protected>

      <Stack.Protected guard={user?.role === 'coach'} redirectTo={first}>
        <Stack.Screen name="(coach)" options={{ headerShown: false }} />
        <Stack.Screen name="coach/session/[id]" />
        <Stack.Screen name="coach/result/[id]" />
      </Stack.Protected>

      <Stack.Protected guard={!!parent?.terms_accepted || user?.role === 'coach'} redirectTo={first}>
        <Stack.Screen name="profile/password" />
      </Stack.Protected>

      <Stack.Protected guard={!!parent?.terms_accepted || user?.role === 'player'} redirectTo={first}>
        <Stack.Screen name="booking/[id]/index" />
      </Stack.Protected>

      <Stack.Protected guard={CAN_CHANGE_SERVER && !user} redirectTo={first}>
        <Stack.Screen name="server" />
      </Stack.Protected>

      <Stack.Protected guard={user?.role === 'player'} redirectTo={first}>
        <Stack.Screen name="player" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Screen name="page/[slug]" />
    </Stack>
  );
}
