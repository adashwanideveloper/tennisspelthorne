import { router } from 'expo-router';
import { ClubLinks } from '../../components/ClubLinks';
import { AccountHead } from '../../components/AccountHead';
import { Fact, Group, LinkRow } from '../../components/Rows';
import { Columns, Screen } from '../../components/Screen';
import { KeyRound } from '../../icons';
import { phone } from '../../lib/format';
import { useSession } from '../../lib/session';

export default function CoachAccount() {
  const { user } = useSession();
  if (user?.role !== 'coach') return null;
  return (
    <Screen tab wide>
      <AccountHead user={user} idLabel="Coach ID" status="Coach" />
      <Columns>
        <Group title="Your details">
          <Fact label="Email" value={user.email} />
          <Fact label="Mobile" value={phone(user.mobile)} />
          {user.qualification && <Fact label="Qualification" value={user.qualification} />}
          <LinkRow icon={KeyRound} title="Change password" onPress={() => router.push('/profile/password')} />
        </Group>
        <ClubLinks />
      </Columns>
    </Screen>
  );
}
