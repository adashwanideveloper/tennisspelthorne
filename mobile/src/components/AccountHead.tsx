import { Text, View } from 'react-native';
import { initials } from '../lib/format';
import { Heading } from './Type';

/** Name, ID and status at the top of the Account tab. */
export function AccountHead({ user, idLabel, status }: { user: { first_name: string; last_name: string; name: string; code: string }; idLabel: string; status: string }) {
  return (
    <View className="mb-8 mt-2 items-center">
      <View className="h-[92px] w-[92px] items-center justify-center rounded-full bg-brand" aria-hidden>
        <Text className="text-[32px] font-bold text-white" allowFontScaling={false}>{initials(user.first_name, user.last_name)}</Text>
      </View>
      <Heading className="mt-4 text-center">{user.name}</Heading>
      <View className="mt-3 flex-row flex-wrap justify-center gap-2">
        <Text className="overflow-hidden rounded-full bg-mist px-3.5 py-1.5 text-[14px] font-semibold text-ink" selectable accessibilityLabel={`${idLabel}, ${user.code}`}>{user.code}</Text>
        <Text className="overflow-hidden rounded-full bg-lime-tint px-3.5 py-1.5 text-[14px] font-semibold text-[#3F5F00]" accessibilityLabel={`Status, ${status}`}>{status}</Text>
      </View>
    </View>
  );
}
