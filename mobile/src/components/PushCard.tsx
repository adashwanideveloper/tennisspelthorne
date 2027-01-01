import { Text, View } from 'react-native';
import { BellRing } from '../icons';
import { usePermission } from '../lib/push';
import { Button } from './Button';
import { IconTile } from './Icon';

/** Explains the notifications before the phone asks, because the phone asks only once. */
export function PushCard({ quiet }: { quiet?: boolean }) {
  const { permission, turnOn } = usePermission();
  // On the home screen we do not go on about it after a "no".
  if (permission !== 'ask' && (quiet || permission !== 'settings')) return null;

  return (
    <View className="mb-6 flex-row gap-3 rounded-[20px] bg-mist p-3.5" style={{ borderCurve: 'continuous' }}>
      <IconTile icon={BellRing} tint="bg-white" />
      <View className="min-w-0 flex-1 items-start">
        <Text className="text-[16px] leading-[21px] font-bold text-ink">Know when something changes</Text>
        <Text className="mt-0.5 text-[14px] leading-[19px] font-normal text-slate">Get a notification when a class moves or a payment is due.</Text>
        <Button title={permission === 'settings' ? 'Open the settings' : 'Turn on notifications'} small onPress={turnOn} className="mt-2.5" />
      </View>
    </View>
  );
}
