import { Text, View } from 'react-native';
import { initials } from '../lib/format';
import { Tag } from './Sessions';
import { Heading } from './Type';

/** Name, ID and status at the top of the Account tab. */
export function AccountHead({ user, idLabel, status }: { user: { first_name: string; last_name: string; name: string; code: string }; idLabel: string; status: string }) {
  return (
    <View className="mb-6 mt-1 flex-row items-center gap-3.5">
      <View className="h-[60px] w-[60px] items-center justify-center rounded-full bg-brand" aria-hidden>
        <Text className="text-[22px] font-bold text-white" allowFontScaling={false}>{initials(user.first_name, user.last_name)}</Text>
      </View>
      <View className="min-w-0 flex-1">
        <Heading className="text-[22px] leading-[27px]">{user.name}</Heading>
        <View className="mt-1 flex-row flex-wrap items-center gap-x-2.5 gap-y-1">
          <Text className="text-[15px] leading-[20px] font-medium text-slate" selectable accessibilityLabel={`${idLabel}, ${user.code}`}>{user.code}</Text>
          <View accessible accessibilityLabel={`Status, ${status}`}><Tag text={status} tone="good" /></View>
        </View>
      </View>
    </View>
  );
}
