import * as AppleAuthentication from 'expo-apple-authentication';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSession } from '../lib/session';
import { appleLogin, googleLogin } from '../lib/social';
import { useOptions } from '../lib/useOptions';
import { useToast } from './Toast';

/** Login with Google and Apple, for the ones the club has set up. Their buttons follow the rules of both companies. */
export function SocialButtons() {
  const options = useOptions();
  const { logIn } = useSession();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const apple = Platform.OS === 'ios' && options?.login?.apple;
  const google = options?.login?.google;
  if (!apple && !google) return null;

  const run = (login: typeof googleLogin) => async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await login();
      if (result) await logIn(result);
    } catch (error) {
      toast((error as Error).message, 'bad');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="mt-6">
      <View className="mb-5 flex-row items-center gap-3"><View className="h-px flex-1 bg-line" /><Text className="text-[14px] font-medium text-slate">or</Text><View className="h-px flex-1 bg-line" /></View>
      <View className="gap-2.5">
        {apple && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={26}
            style={{ height: 52, width: '100%' }}
            onPress={run(appleLogin)}
          />
        )}
        {google && (
          <Pressable onPress={run(googleLogin)} disabled={busy} accessibilityRole="button" accessibilityLabel="Continue with Google" className="h-[52px] flex-row items-center justify-center gap-3 rounded-full border border-[#747775] bg-white active:opacity-70">
            <GoogleMark />
            <Text className="text-[17px] font-semibold text-[#1F1F1F]" maxFontSizeMultiplier={1.3}>Continue with Google</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const GoogleMark = () => (
  <Svg width={20} height={20} viewBox="0 0 48 48">
    <Path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" />
    <Path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" />
    <Path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z" />
    <Path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" />
  </Svg>
);
