import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from '../icons';
import { shortDate } from '../lib/format';
import { color } from '../theme';
import type { Payment } from '../types';
import { Tag } from './Sessions';

export function PaymentRow({ payment }: { payment: Payment }) {
  return (
    <Pressable onPress={() => router.push(`/payment/${payment.id}`)} accessibilityRole="button" accessibilityLabel={`${payment.description}, ${payment.amount}, ${payment.status_label}`} className="mb-2.5 flex-row items-center gap-2.5 rounded-[20px] bg-mist py-3 pl-4 pr-3 active:opacity-70" style={{ borderCurve: 'continuous' }}>
      <View className="min-w-0 flex-1">
        <View className="flex-row justify-between gap-3">
          <Text className="flex-1 text-[16px] leading-[21px] font-bold text-ink">{payment.description}</Text>
          <Text className="text-[16px] leading-[21px] font-bold text-ink">{payment.amount}</Text>
        </View>
        <View className="mt-1.5 flex-row items-center justify-between gap-3">
          <View><Tag text={payment.status_label} /></View>
          <Text className="text-[14px] leading-[19px] font-normal text-slate">{shortDate((payment.paid_at ?? payment.created_at).slice(0, 10))}</Text>
        </View>
      </View>
      <ChevronRight size={18} color={color.faint} strokeWidth={2.2} />
    </Pressable>
  );
}
