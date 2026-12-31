import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform } from 'react-native';
import { siteUrl } from '../config';
import { color } from '../theme';

/** Opens a page of the club's website, or another address, in a sheet inside the app, so people do not lose their place. */
export function openSite(path: string) {
  const url = path.startsWith('http') ? path : siteUrl(path);
  if (Platform.OS === 'web') return void Linking.openURL(url);
  WebBrowser.openBrowserAsync(url, { controlsColor: color.brand, presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET }).catch(() => Linking.openURL(url).catch(() => {}));
}
