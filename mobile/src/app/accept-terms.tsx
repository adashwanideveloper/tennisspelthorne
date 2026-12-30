import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Group, LinkRow } from '../components/Rows';
import { Screen } from '../components/Screen';
import { api } from '../lib/api';
import { useParent } from '../lib/session';
import { useForm } from '../lib/useForm';
import type { User } from '../types';

/** Parents added by the club see this once, because they never went through "Create account". */
export default function AcceptTerms() {
  const { user, setUser, logOut } = useParent();
  const insets = useSafeAreaInsets();
  const form = useForm({});

  return (
    <Screen title={`Welcome, ${user.first_name}`} intro="The club has set up your account. Please read and accept these before you continue." message={form.message} contentContainerStyle={{ paddingTop: insets.top + 40 }}>
      <Group>
        <LinkRow title="Terms and conditions" onPress={() => router.push('/page/terms')} />
        <LinkRow title="Privacy policy" onPress={() => router.push('/page/privacy')} />
      </Group>
      <Button title="Accept and continue" busy={form.busy} onPress={() => form.submit(async () => setUser(await api<User>('POST', '/profile/accept-terms', { accept_terms: true })))} />
      <Button title="Log out" kind="plain" onPress={logOut} />
    </Screen>
  );
}
