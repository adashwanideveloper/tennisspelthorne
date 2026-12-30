import { CalendarDays, Clock, MapPin, Medal, UserRound, Users } from '../icons';
import { dayName } from '../lib/format';
import type { Session } from '../types';
import { Fact, Group } from './Rows';

/** When, where and with whom. The address opens the map. */
export function SessionFacts({ session, short }: { session: Session; short?: boolean }) {
  const place = [session.location.name, session.location.address].filter(Boolean).join(', ');
  return (
    <Group>
      <Fact icon={CalendarDays} label="Day" value={dayName(session.date)} />
      <Fact icon={Clock} label="Time" value={session.times} />
      <Fact icon={MapPin} label="Location" value={place} href={`https://maps.google.com/?q=${encodeURIComponent(place)}`} />
      <Fact icon={UserRound} label="Coach" value={session.coach ?? 'To be announced'} />
      {!short && <Fact icon={Users} label="Ages" value={session.ages.replace(/^Ages? /, '')} />}
      {!short && <Fact icon={Medal} label="Level" value={session.level} />}
    </Group>
  );
}
