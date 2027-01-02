import type { Feature, Overview } from '../types';
import { useSession } from './session';
import { useLoad } from './useLoad';

/**
 * Which parts of the app the club's server already has. The server sends them with every login, and the app hides the others.
 * So nothing in the app changes when a part is added to the server: it appears at the next start.
 */
export function useFeatures() {
  const { user } = useSession();
  const has = (feature: Feature) => user?.features?.includes(feature) ?? true;
  return { bookings: has('bookings'), messages: has('messages'), memberships: has('memberships') };
}

/** What comes next for the family: sessions, messages, memberships and payments. */
export function useOverview() {
  const { bookings, messages, memberships } = useFeatures();
  return useLoad<Overview>(bookings || messages || memberships ? '/overview' : null);
}
