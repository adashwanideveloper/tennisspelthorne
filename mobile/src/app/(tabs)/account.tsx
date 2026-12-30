import { router } from 'expo-router';
import { KeyRound, Mail, MailWarning, Phone, UserRoundPen } from '../../icons';
import { Text, View } from 'react-native';
import { ClubLinks } from '../../components/ClubLinks';
import { Fact, Group, LinkRow } from '../../components/Rows';
import { Screen } from '../../components/Screen';
import { Heading } from '../../components/Type';
import { initials, phone } from '../../lib/format';
import { useParent } from '../../lib/session';

export default function Account() {
  const { user } = useParent();
  return (
    <Screen tab>
      <View className="mb-8 mt-2 items-center">
        <View className="h-[92px] w-[92px] items-center justify-center rounded-full bg-brand" aria-hidden>
          <Text className="text-[32px] font-bold text-white" allowFontScaling={false}>{initials(user.first_name, user.last_name)}</Text>
        </View>
        <Heading className="mt-4 text-center">{user.name}</Heading>
        <View className="mt-3 flex-row flex-wrap justify-center gap-2">
          <Text className="rounded-full bg-mist px-3.5 py-1.5 text-[14px] font-semibold text-ink" selectable accessibilityLabel={`Parent ID, ${user.code}`}>{user.code}</Text>
          <Text className="rounded-full bg-lime-tint px-3.5 py-1.5 text-[14px] font-semibold text-[#3F5F00]" accessibilityLabel={`Status, ${user.status}`}>{user.status}</Text>
        </View>
      </View>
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
