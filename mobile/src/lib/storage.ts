import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const web = Platform.OS === 'web';

/** Values live in the iOS Keychain or Android Keystore. The web preview has neither. */
const store = (key: string) => ({
  get: async () => (web ? localStorage.getItem(key) : SecureStore.getItemAsync(key)),
  set: async (value: string) => (web ? localStorage.setItem(key, value) : SecureStore.setItemAsync(key, value)),
  clear: async () => (web ? localStorage.removeItem(key) : SecureStore.deleteItemAsync(key)),
});

export const tokenStore = store('session_token');
/** Only used by test builds, see CAN_CHANGE_SERVER. */
export const serverStore = store('server_address');
