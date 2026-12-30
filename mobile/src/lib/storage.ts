import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'session_token';
const web = Platform.OS === 'web';

/** The login token lives in the iOS Keychain or Android Keystore. The web preview has neither. */
export const tokenStore = {
  get: async () => (web ? localStorage.getItem(KEY) : SecureStore.getItemAsync(KEY)),
  set: async (token: string) => (web ? localStorage.setItem(KEY, token) : SecureStore.setItemAsync(KEY, token)),
  clear: async () => (web ? localStorage.removeItem(KEY) : SecureStore.deleteItemAsync(KEY)),
};
