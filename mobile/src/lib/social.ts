import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { siteUrl } from '../config';
import type { User } from '../types';
import { api, ApiError } from './api';

type Login = { token: string; user: User };
const failed = (message: string) => new ApiError(message, 0);

/** In a browser the page is left for Google, so the secret has to survive that. */
const WEB_SECRET = 'google_secret';

/** Google's page opens in the browser. The app gets a ticket back that only works together with its own secret. */
export async function googleLogin(): Promise<Login | null> {
  const secret = Array.from(Crypto.getRandomBytes(32), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const challenge = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, secret);
  const back = Platform.OS === 'web' ? `${window.location.origin}/login` : Linking.createURL('login');
  const url = siteUrl(`/login/google?return_to=${encodeURIComponent(back)}&challenge=${challenge}`);

  if (Platform.OS === 'web') {
    sessionStorage.setItem(WEB_SECRET, secret);
    window.location.assign(url);
    return null;
  }

  const result = await WebBrowser.openAuthSessionAsync(url, back);
  if (result.type !== 'success') return null;
  const { ticket, problem } = Linking.parse(result.url).queryParams ?? {};
  return finishGoogle(ticket, problem, secret);
}

export async function finishGoogle(ticket: unknown, problem: unknown, secret = Platform.OS === 'web' ? sessionStorage.getItem(WEB_SECRET) : null): Promise<Login | null> {
  if (problem === 'cancelled') return null;
  if (typeof ticket !== 'string' || !secret) throw failed(typeof problem === 'string' ? problem : 'The login with Google did not work. Please try again.');
  return api<Login>('POST', '/auth/login-with-ticket', { ticket, secret });
}

/** The window of the iPhone itself. Apple tells the name only the very first time. */
export async function appleLogin(): Promise<Login | null> {
  try {
    const { FULL_NAME, EMAIL } = AppleAuthentication.AppleAuthenticationScope;
    const { identityToken, fullName } = await AppleAuthentication.signInAsync({ requestedScopes: [FULL_NAME, EMAIL] });
    return await api<Login>('POST', '/auth/apple', { identity_token: identityToken, first_name: fullName?.givenName ?? null, last_name: fullName?.familyName ?? null });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw failed('The login with Apple did not work. Please try again.');
  }
}
