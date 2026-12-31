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
    <View className="mb-7 rounded-[24px] bg-mist p-4" style={{ borderCurve: 'continuous' }}>
      <View className="flex-row items-center gap-3.5">
        <IconTile icon={BellRing} size={48} tint="bg-white" />
        <View className="flex-1">
          <Text className="text-[17px] leading-[23px] font-bold text-ink">Know when something changes</Text>
          <Text className="text-[14px] leading-[20px] font-normal text-slate">Get a notification when a class moves or a payment is due.</Text>
        </View>
      </View>
      <Button title={permission === 'settings' ? 'Open the settings' : 'Turn on notifications'} small onPress={turnOn} className="mt-4" />
    </View>
  );
}
