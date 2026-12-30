import { router } from 'expo-router';
import { ClubLinks } from '../../components/ClubLinks';
import { AccountHead } from '../../components/AccountHead';
import { Fact, Group, LinkRow } from '../../components/Rows';
import { Screen } from '../../components/Screen';
import { KeyRound, Mail, Medal, Phone } from '../../icons';
import { phone } from '../../lib/format';
import { useSession } from '../../lib/session';

export default function CoachAccount() {
  const { user } = useSession();
  if (user?.role !== 'coach') return null;
  return (
    <Screen tab>
      <AccountHead user={user} idLabel="Coach ID" status="Coach" />
      <Group title="Your details">
        <Fact icon={Mail} label="Email" value={user.email} />
        <Fact icon={Phone} label="Mobile" value={phone(user.mobile)} />
        {user.qualification && <Fact icon={Medal} label="Qualification" value={user.qualification} />}
        <LinkRow icon={KeyRound} title="Change password" onPress={() => router.push('/profile/password')} />
      </Group>
      <ClubLinks />
    </Screen>
  );
}
