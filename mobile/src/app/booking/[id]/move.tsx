import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Confirm } from '../../../components/Dialog';
import { Empty, Loading, Problem, Screen } from '../../../components/Screen';
import { SessionCard } from '../../../components/Sessions';
import { useToast } from '../../../components/Toast';
import { Section } from '../../../components/Type';
import { CalendarDays } from '../../../icons';
import { api } from '../../../lib/api';
import { dayName } from '../../../lib/format';
import { useLoad } from '../../../lib/useLoad';
import type { Booking, OpenSession } from '../../../types';

/** Other dates for a booking. Only what can really be chosen is in the list. */
export default function MoveBooking() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: booking, error: bookingError, reload } = useLoad<Booking>(`/bookings/${id}`);
  const list = useLoad<{ sessions: OpenSession[] }>(booking && `/sessions?kind=${booking.session.kind}&player_id=${booking.player.id}&booking_id=${id}`);
  const [to, setTo] = useState<OpenSession | null>(null);
  const toast = useToast();

  if (!booking || !list.data) {
    const error = bookingError ?? list.error;
    return error ? <Problem message={error} retry={() => void (booking ? list.reload() : reload())} /> : <Loading />;
  }
  const open = list.data.sessions.filter((session) => session.state === 'open');

  return (
    <Screen title="Move to another date" intro={`${booking.player.first_name} is booked for ${dayName(booking.session.date)}, ${booking.session.times}.`}>
      {open.length === 0 && <Empty icon={CalendarDays} title="No other dates" text="There are no free places in the next three weeks." />}
      {open.map((session, index) => (
        <Row key={session.id} title={session.date !== open[index - 1]?.date ? dayName(session.date) : null}>
          <SessionCard session={session} onPress={() => setTo(session)} />
        </Row>
      ))}
      <Confirm
        open={!!to}
        onClose={() => setTo(null)}
        title="Move the booking?"
        text={to ? `${booking.player.first_name} plays on ${dayName(to.date)}, ${to.times}, at ${to.location.name}.${to.price_pence > 0 ? ` This session costs ${to.price}, to be paid at the club.` : ''}` : ''}
        action="Move booking"
        onConfirm={async () => {
          if (!to) return;
          try {
            await api('POST', `/bookings/${id}/move`, { session_id: to.id, price_pence: to.price_pence });
          } catch (error) {
            void list.reload();
            throw error;
          }
          setTo(null);
          toast('Booking moved');
          router.back();
        }}
      />
    </Screen>
  );
}

function Row({ title, children }: { title: string | null; children: React.ReactNode }) {
  return <>{title && <Section className="mb-2.5 mt-2">{title}</Section>}{children}</>;
}
