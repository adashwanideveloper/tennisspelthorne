import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { color } from '../theme';
import type { Payment } from '../types';
import { api } from './api';

/** Where the payment page sends people back to. While the app is open, app/+native-intent.tsx keeps the screen they are on. */
const returnTo = () => (Platform.OS === 'web' ? `${window.location.origin}/payments` : Linking.createURL('payments'));

/**
 * Makes a payment on the server and opens the secure payment page. The screen of the payment waits behind it,
 * so people see the result however they come back.
 */
export async function pay(path: string, body: Record<string, unknown> = {}, how: 'push' | 'replace' = 'push') {
  const { payment, url } = await api<{ payment: Payment; url: string | null }>('POST', path, { ...body, return_to: returnTo() });
  router[how](`/payment/${payment.id}`);
  if (url) await openPayPage(url);
}

/** Resolves when the page is closed on an iPhone, and at once on Android. */
export async function openPayPage(url: string) {
  if (Platform.OS === 'web') return window.location.assign(url);
  // The button "Back to the app" opens the app, but an iPhone leaves the page on top of it.
  const link = Platform.OS === 'ios' ? Linking.addEventListener('url', () => void WebBrowser.dismissBrowser()) : null;
  try {
    await WebBrowser.openBrowserAsync(url, { controlsColor: color.brand, presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET });
  } catch {
    await Linking.openURL(url).catch(() => {});
  } finally {
    link?.remove();
  }
}
