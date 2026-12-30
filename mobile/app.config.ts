import type { ExpoConfig } from 'expo/config';

const name = 'Spelthorne Community Tennis';

// Phones block plain http:// in installed builds. It is only allowed when the build is
// pointed at a laptop or test server, never when the API address uses https://.
const usesPlainHttp = process.env.EXPO_PUBLIC_API_URL?.startsWith('http://') ?? false;

const config: ExpoConfig = {
  name,
  slug: 'spelthorne-community-tennis',
  scheme: 'spelthornetennis',
  version: '1.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  backgroundColor: '#F3F6FA',
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: 'com.spelthornecommunitytennis.app',
    supportsTablet: true,
    infoPlist: {
      CFBundleDisplayName: 'Spelthorne',
      ITSAppUsesNonExemptEncryption: false,
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: usesPlainHttp, NSAllowsLocalNetworking: true },
    },
  },
  android: {
    package: 'com.spelthornecommunitytennis.app',
    adaptiveIcon: { backgroundColor: '#1668E3', foregroundImage: './assets/adaptive-icon.png', monochromeImage: './assets/adaptive-icon-mono.png' },
  },
  web: { favicon: './assets/favicon.png', bundler: 'metro', output: 'single' },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    'expo-system-ui',
    ['expo-splash-screen', { backgroundColor: '#1668E3', image: './assets/splash.png', imageWidth: 140 }],
    ['expo-image-picker', { photosPermission: `${name} uses the photo you choose as your child's profile picture.`, cameraPermission: false, microphonePermission: false }],
    ['expo-build-properties', { android: { usesCleartextTraffic: usesPlainHttp } }],
  ],
};

export default config;
