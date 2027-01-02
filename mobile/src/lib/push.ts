import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { color } from '../theme';
import { api } from './api';
import { openLink } from './links';
import { setPushToken } from './pushToken';
import { useSession } from './session';
import { useFeatures } from './useFeatures';

const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;

// Notifications need the club's own Expo project, and an installed app: Expo Go and browsers cannot receive them.
const Notifications: typeof import('expo-notifications') | null =
  projectId && Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient ? require('expo-notifications') : null;

Notifications?.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

async function register() {
  if (!Notifications) return;
  try {
    if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'Messages from the club', importance: Notifications.AndroidImportance.HIGH, lightColor: color.brand });
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api('POST', '/push-tokens', { token: data });
    setPushToken(data);
  } catch {
    // The messages are still behind the bell and in the email. The next start tries again.
  }
}

/** Keeps this phone's address on the account, and opens the right screen when someone taps a notification. */
export function usePush() {
  const { user } = useSession();
  const { messages } = useFeatures();
  const family = messages && user?.role === 'parent' && user.terms_accepted ? user.code : null;

  useEffect(() => {
    if (!Notifications || !family) return;
    void Notifications.getPermissionsAsync().then(({ granted }) => (granted ? register() : undefined));

    const open = (response: import('expo-notifications').NotificationResponse | null) => {
      const link = response?.notification.request.content.data?.link;
      if (typeof link === 'string') openLink(link);
    };
    // The tap that started the app came before anyone could listen.
    open(Notifications.getLastNotificationResponse());
    Notifications.clearLastNotificationResponse();
    const taps = Notifications.addNotificationResponseReceivedListener(open);
    return () => taps.remove();
  }, [family]);
}

type Permission = 'unavailable' | 'on' | 'ask' | 'settings';

/** Whether notifications are on, and the button that switches them on. */
export function usePermission() {
  const [permission, setPermission] = useState<Permission>('unavailable');

  const look = useCallback(async () => {
    if (!Notifications) return;
    const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
    setPermission(granted ? 'on' : canAskAgain ? 'ask' : 'settings');
  }, []);

  useEffect(() => {
    void look();
    // Someone may come back from the phone's settings.
    const state = AppState.addEventListener('change', (next) => next === 'active' && void look());
    return () => state.remove();
  }, [look]);

  const turnOn = async () => {
    if (!Notifications) return;
    if (permission === 'settings') return void Linking.openSettings();
    const { granted } = await Notifications.requestPermissionsAsync();
    if (granted) await register();
    await look();
  };

  return { permission, turnOn };
}
