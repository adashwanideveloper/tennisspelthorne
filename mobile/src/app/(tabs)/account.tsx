import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClubLinks } from '../../components/ClubLinks';
import { Fact, Group, LinkRow } from '../../components/Rows';
import { Screen } from '../../components/Screen';
import { phone } from '../../lib/format';
import { useParent } from '../../lib/session';

export default function Account() {
  const { user } = useParent();
  const insets = useSafeAreaInsets();

  return (
    <Screen title={user.name} contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 28 }}>
      <Group>
        <Fact label="Parent ID" value={user.code} />
        <Fact label="Status" value={user.status} />
        <Fact label="Email" value={user.email} />
        <Fact label="Mobile" value={phone(user.mobile)} />
      </Group>
      <Group>
        {user.pending_email && <LinkRow title="Confirm your new email" note={user.pending_email} onPress={() => router.push('/profile/email')} />}
        <LinkRow title="Edit profile" onPress={() => router.push('/profile/edit')} />
        <LinkRow title="Change password" onPress={() => router.push('/profile/password')} />
      </Group>
      <ClubLinks />
    </Screen>
  );
}
