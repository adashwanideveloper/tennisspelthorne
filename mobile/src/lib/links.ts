import { router, type Href } from 'expo-router';
import { openSite } from './website';

/** The server names a place in a message or banner, the app knows the screen for it. */
export const screenFor = (link: string): Href => (link === '/bookings' ? '/book?view=mine' : link === '/book' ? '/book?view=find' : (link as Href));

/** Opens a screen of the app, or a website for links that start with https:// */
export function openLink(link: string) {
  if (/^https?:/i.test(link)) openSite(link);
  else router.push(screenFor(link));
}
