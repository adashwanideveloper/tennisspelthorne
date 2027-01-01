import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { PageBody } from '../../components/PageBody';
import { Fact, Group } from '../../components/Rows';
import { Loading, Problem, Screen } from '../../components/Screen';
import { api } from '../../lib/api';
import { phone } from '../../lib/format';
import type { Page } from '../../types';

export default function PageScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api<Page>('GET', `/pages/${slug}`).then(setPage, (e: Error) => setError(e.message));
  }, [slug]);
  useEffect(load, [load]);

  if (error) return <Problem message={error} retry={load} />;
  if (!page) return <Loading />;

  const { email, phone: number } = page.contact ?? {};
  const address = page.contact?.address?.replace(/\s*\n\s*/g, ', ');
  const map = address && (Platform.OS === 'ios' ? 'https://maps.apple.com/?q=' : 'https://www.google.com/maps/search/?api=1&query=') + encodeURIComponent(address);

  return (
    <Screen title={page.title}>
      <PageBody text={page.body} />
      {(email || number || address) && (
        <Group>
          {email && <Fact label="Email" value={email} href={`mailto:${email}`} />}
          {number && <Fact label="Phone" value={phone(number)} href={`tel:${number}`} />}
          {address && map && <Fact label="Address" value={address} href={map} />}
        </Group>
      )}
    </Screen>
  );
}
