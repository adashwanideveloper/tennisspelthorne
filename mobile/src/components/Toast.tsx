import { Toast, useToast as useHeroToast } from 'heroui-native/toast';
import { Check, X } from '../icons';
import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { AccessibilityInfo, Platform, Text, View } from 'react-native';
import { color } from '../theme';

/** A short message at the top of the screen, such as "Password changed". */
export function useToast() {
  const { toast } = useHeroToast();
  return useCallback(
    (message: string, kind: 'good' | 'bad' = 'good') => {
      if (Platform.OS !== 'web') void Haptics.notificationAsync(kind === 'good' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning);
      AccessibilityInfo.announceForAccessibility(message);
      toast.show({
        duration: 3500,
        component: (props) => (
          <Toast {...props} placement="top" className="flex-row items-center gap-3 rounded-[20px] bg-ink p-3.5">
            <View className={`h-7 w-7 items-center justify-center rounded-full ${kind === 'good' ? 'bg-lime' : 'bg-danger'}`}>
              {kind === 'good' ? <Check size={17} color={color.ink} strokeWidth={3} /> : <X size={17} color={color.white} strokeWidth={3} />}
            </View>
            <Text className="flex-1 text-[16px] leading-[21px] font-semibold text-white">{message}</Text>
          </Toast>
        ),
      });
    },
    [toast],
  );
}

/** The small tap that phones give when a choice changes. */
export const tick = () => {
  if (Platform.OS !== 'web') void Haptics.selectionAsync();
};
