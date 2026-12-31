import type { ExpoConfig } from 'expo/config';
import { AndroidConfig, withStringsXml } from 'expo/config-plugins';
import brand from './brand.json';

// The names and icons are made by "composer brand" in the backend folder.
const name = brand.name;

// Phones block plain http:// in installed builds. It is only allowed when the build is
// pointed at a laptop or test server, never when the API address uses https://.
// Test builds also allow it, because there the tester types the address of a laptop.
const usesPlainHttp = process.env.EXPO_PUBLIC_TEST_BUILD === '1' || (process.env.EXPO_PUBLIC_API_URL?.startsWith('http://') ?? false);

// Notifications on the phone need the club's own Expo project, and Firebase for Android (docs/GO-LIVE.md).
const easProject = process.env.EAS_PROJECT_ID;

// The GitHub build passes its run number, so every new build installs over the previous one.
const buildNumber = Number(process.env.BUILD_NUMBER) || 1;

// The version people see in the stores. Raise it for every update there.
const version = '1.0.0';

// A store build without a real address would open on the family's phone and find nothing.
if (process.env.STORE_BUILD === '1' && !process.env.EXPO_PUBLIC_API_URL?.match(/^https:\/\/.+\/api$/)) {
  throw new Error('A store build needs EXPO_PUBLIC_API_URL, for example https://app.your-domain.com/api');
}

const config: ExpoConfig = {
  name,
  slug: 'spelthorne-community-tennis',
  scheme: 'spelthornetennis',
  version,
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  backgroundColor: '#FFFFFF',
  icon: './assets/icon.png',
  ios: {
    buildNumber: String(buildNumber),
    bundleIdentifier: 'com.spelthornecommunitytennis.app',
    // For iPhones, as agreed. It also runs on an iPad, in the size of an iPhone.
    supportsTablet: false,
    usesAppleSignIn: true,
    infoPlist: {
      CFBundleDisplayName: brand.app_label,
      ITSAppUsesNonExemptEncryption: false,
      ...(usesPlainHttp && { NSLocalNetworkUsageDescription: `${name} connects to the test server on your Wi-Fi.` }),
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: usesPlainHttp, NSAllowsLocalNetworking: true },
    },
  },
  android: {
    versionCode: buildNumber,
    package: 'com.spelthornecommunitytennis.app',
    // Only for the error window while developing. Google asks questions about it.
    ...(process.env.STORE_BUILD === '1' && { blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'] }),
    adaptiveIcon: { backgroundColor: '#FFFFFF', foregroundImage: './assets/adaptive-icon.png' },
    ...(process.env.GOOGLE_SERVICES_JSON && { googleServicesFile: process.env.GOOGLE_SERVICES_JSON }),
  },
  web: { favicon: './assets/favicon.png', bundler: 'metro', output: 'single' },
  ...(easProject && { extra: { eas: { projectId: easProject } } }),
  plugins: [
    'expo-router',
    'expo-apple-authentication',
    ['expo-notifications', { icon: './assets/notification.png', color: '#0069A8', mode: process.env.STORE_BUILD === '1' ? 'production' : 'development' }],
    'expo-secure-store',
    'expo-system-ui',
    // Android shows only what fits in a circle of 192.
    ['expo-splash-screen', { backgroundColor: '#FFFFFF', image: './assets/splash.png', imageWidth: 200, android: { imageWidth: 145 } }],
    ['expo-image-picker', { photosPermission: `${name} uses the photo you choose as your child's profile picture.`, cameraPermission: false, microphonePermission: false }],
    ['expo-build-properties', { android: { usesCleartextTraffic: usesPlainHttp } }],
  ],
};

// Android would otherwise show the long name under the icon and cut it off.
export default withStringsXml(config, (c) => {
  c.modResults = AndroidConfig.Strings.setStringItem([{ $: { name: 'app_name' }, _: brand.app_label }], c.modResults);
  return c;
});
