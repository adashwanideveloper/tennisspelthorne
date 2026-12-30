import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const web = Platform.OS === 'web';

/** Values live in the iOS Keychain or Android Keystore. The web preview has neither. */
const store = (key: string) => ({
  get: async () => (web ? localStorage.getItem(key) : SecureStore.getItemAsync(key).catch(() => null)),
  // When a device refuses to save, the app still works until it is closed.
  set: async (value: string) => (web ? localStorage.setItem(key, value) : SecureStore.setItemAsync(key, value).catch(() => {})),
  clear: async () => (web ? localStorage.removeItem(key) : SecureStore.deleteItemAsync(key).catch(() => {})),
});

export const tokenStore = store('session_token');
/** Only used by test builds, see CAN_CHANGE_SERVER. */
export const serverStore = store('server_address');
