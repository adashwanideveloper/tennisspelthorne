import Constants from 'expo-constants';
import { Platform } from 'react-native';

function laptopAddress() {
  // While developing, the phone already knows the laptop's address: it loads the app from there.
  const host = Platform.OS === 'web' ? window.location.hostname : Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:8000/api`;
}

/** The only place the backend's address is decided. Set EXPO_PUBLIC_API_URL in mobile/.env to change it. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || laptopAddress()).replace(/\/+$/, '');

/** Photo links from the API start with /api, so they need the server's address in front. */
export const SERVER_URL = API_URL.replace(/\/api$/, '');
