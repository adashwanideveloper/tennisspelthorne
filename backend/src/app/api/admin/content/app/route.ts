import { z } from 'zod';
import { appLinks, saveSettings } from '@/server/club';
import { admin } from '@/server/http';
import { check, optional, text } from '@/server/rules';

const link = (start: RegExp, message: string) => optional(text('link', 255).refine((value) => start.test(value) && URL.canParse(value), message));

const rules = z.object({
  ios: link(/^https:\/\/(apps|testflight)\.apple\.com\//i, 'Please paste the link of the App Store. It starts with https://apps.apple.com/.'),
  android: link(/^https:\/\/play\.google\.com\//i, 'Please paste the link of Google Play. It starts with https://play.google.com/.'),
});

/** The buttons "Get the app" on the website. Without a link it says that the app is coming soon. */
export const PUT = admin('content', async ({ body }) => {
  await saveSettings('app_', check(rules, body));
  return { data: await appLinks() };
});
