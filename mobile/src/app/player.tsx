import { ClubLinks } from '../components/ClubLinks';
import { PlayerProfile } from '../components/PlayerProfile';
import { useSession } from '../lib/session';

/** What a child sees with their own login: their profile, and nothing they can change. */
export default function PlayerHome() {
  const { user } = useSession();
  return user?.role === 'player' ? <PlayerProfile player={user.player} top><ClubLinks /></PlayerProfile> : null;
}
