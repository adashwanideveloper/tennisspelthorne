import { router } from 'expo-router';
import { CreditCard, KeyRound, MailWarning, TicketCheck, Trash2, UserRoundPen } from '../../icons';
import { AccountHead } from '../../components/AccountHead';
import { ClubLinks } from '../../components/ClubLinks';
import { Fact, Group, LinkRow } from '../../components/Rows';
import { Columns, Screen } from '../../components/Screen';
import { phone } from '../../lib/format';
import { useParent } from '../../lib/session';
import { useFeatures } from '../../lib/useFeatures';

export default function Account() {
  const { user } = useParent();
  const { memberships } = useFeatures();
  return (
    <Screen tab wide>
      <AccountHead user={user} idLabel="Parent ID" status={user.status} />
      <Columns>
        <>
          <Group title="Your details">
            <Fact label="Email" value={user.email} />
            <Fact label="Mobile" value={phone(user.mobile)} />
            {user.pending_email && <LinkRow icon={MailWarning} title="Confirm your new email" note={user.pending_email} onPress={() => router.push('/profile/email')} />}
            <LinkRow icon={UserRoundPen} title="Edit profile" onPress={() => router.push('/profile/edit')} />
            <LinkRow icon={KeyRound} title={user.has_password ? 'Change password' : 'Set a password'} onPress={() => router.push('/profile/password')} />
            <LinkRow icon={Trash2} title="Delete account" onPress={() => router.push('/profile/delete')} />
          </Group>
          {memberships && (
            <Group title="Membership and payments">
              <LinkRow icon={TicketCheck} title="Memberships" onPress={() => router.navigate('/membership')} />
              <LinkRow icon={CreditCard} title="Payments and receipts" onPress={() => router.push('/payments')} />
            </Group>
          )}
        </>
        <ClubLinks />
      </Columns>
    </Screen>
  );
}
