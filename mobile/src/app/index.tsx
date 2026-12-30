import { Redirect } from 'expo-router';
import { useSession } from '../lib/session';

/** The start of the app: sends each person to their first screen. */
export default function Start() {
  const { user } = useSession();
  if (!user) return <Redirect href="/welcome" />;
  if (user.role === 'player') return <Redirect href="/player" />;
  if (user.role === 'coach') return <Redirect href="/sessions" />;
  return <Redirect href={user.terms_accepted ? '/home' : '/accept-terms'} />;
}
