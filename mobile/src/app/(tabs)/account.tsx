import { router } from 'expo-router';
import { KeyRound, Mail, MailWarning, Phone, UserRoundPen } from '../../icons';
import { AccountHead } from '../../components/AccountHead';
import { ClubLinks } from '../../components/ClubLinks';
import { Fact, Group, LinkRow } from '../../components/Rows';
import { Screen } from '../../components/Screen';
import { phone } from '../../lib/format';
import { useParent } from '../../lib/session';

export default function Account() {
  const { user } = useParent();
  return (
    <Screen tab>
      <AccountHead user={user} idLabel="Parent ID" status={user.status} />
      <Group title="Your details">
        <Fact icon={Mail} label="Email" value={user.email} />
        <Fact icon={Phone} label="Mobile" value={phone(user.mobile)} />
        {user.pending_email && <LinkRow icon={MailWarning} title="Confirm your new email" note={user.pending_email} onPress={() => router.push('/profile/email')} />}
        <LinkRow icon={UserRoundPen} title="Edit profile" onPress={() => router.push('/profile/edit')} />
        <LinkRow icon={KeyRound} title="Change password" onPress={() => router.push('/profile/password')} />
      </Group>
      <ClubLinks />
    </Screen>
  );
}
