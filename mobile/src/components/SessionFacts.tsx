import { dayName, wholePostcode } from '../lib/format';
import type { Session } from '../types';
import { Fact, Group } from './Rows';

/** When, where and with whom. The address opens the map. `short` goes below a ticket, which already says when. */
export function SessionFacts({ session, short }: { session: Session; short?: boolean }) {
  const place = [session.location.name, session.location.address].filter(Boolean).join(', ');
  return (
    <Group>
      {!short && <Fact label="Day" value={dayName(session.date)} />}
      {!short && <Fact label="Time" value={session.times} />}
      <Fact label="Location" value={wholePostcode(place)} href={`https://maps.google.com/?q=${encodeURIComponent(place)}`} />
      <Fact label="Coach" value={session.coach ?? 'To be announced'} />
      {!short && <Fact label="Ages" value={session.ages.replace(/^Ages? /, '')} />}
      {!short && <Fact label="Level" value={session.level} />}
    </Group>
  );
}
