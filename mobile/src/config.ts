import Constants from 'expo-constants';
import { Platform } from 'react-native';

/** Test builds let the tester type the server's address, because a laptop or ngrok address changes often. */
export const CAN_CHANGE_SERVER = __DEV__ || process.env.EXPO_PUBLIC_TEST_BUILD === '1';

function laptopAddress() {
  // While developing, the phone already knows the laptop's address: it loads the app from there.
  const host = Platform.OS === 'web' ? window.location.hostname : Constants.expoConfig?.hostUri?.split(':')[0];
  return host ? `http://${host}:8000/api` : null;
}

/** The address of the backend. Set EXPO_PUBLIC_API_URL in mobile/.env, or when building, to change it. */
let apiUrl = (process.env.EXPO_PUBLIC_API_URL || laptopAddress())?.replace(/\/+$/, '') ?? null;

export const getApiUrl = () => apiUrl;
export const setApiUrl = (url: string) => {
  apiUrl = url;
};

/** "192.168.1.20:8000" and "https://club.example.com/admin/" both become a full API address. */
export function apiUrlFrom(typed: string) {
  const text = typed.trim();
  const isLocal = /^(https?:\/\/)?(localhost|\d+\.\d+\.\d+\.\d+)/i.test(text);
  const [, scheme, host] = /^(https?:\/\/)?([a-z0-9.-]+(?::\d+)?)(?:\/.*)?$/i.exec(text) ?? [];
  if (!host) return null;
  return `${scheme?.toLowerCase() ?? (isLocal ? 'http://' : 'https://')}${host}${isLocal && !host.includes(':') ? ':8000' : ''}/api`;
}

/** Photo links from the API start with /api, so they need the server's address in front. */
export const siteUrl = (path: string) => `${(apiUrl ?? '').replace(/\/api$/, '')}${path}`;
