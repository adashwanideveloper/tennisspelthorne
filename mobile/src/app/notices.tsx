import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { PushCard } from '../components/PushCard';
import { IconTile } from '../components/Icon';
import { Empty, Loading, Problem, Screen } from '../components/Screen';
import { Bell, CalendarCheck, CalendarClock, CalendarSync, CalendarX, ClipboardCheck, Info, Megaphone, ReceiptText, TicketCheck, type LucideIcon } from '../icons';
import { api } from '../lib/api';
import { ago } from '../lib/format';
import { screenFor } from '../lib/links';
import { useLoad } from '../lib/useLoad';
import { color } from '../theme';
import type { Notice } from '../types';

const ICONS: Record<string, LucideIcon> = { booking: CalendarCheck, cancelled: CalendarX, changed: CalendarSync, reminder: CalendarClock, result: ClipboardCheck, payment: ReceiptText, membership: TicketCheck, news: Megaphone, info: Info };

export default function Notices() {
  const { data, error, reload, refreshing, onRefresh } = useLoad<Notice[]>('/notices');
  const unread = data?.some((notice) => !notice.read_at);

  // Seen is read. The dots stay until the screen is opened again.
  useEffect(() => {
    if (unread) api('POST', '/notices/read').catch(() => {});
  }, [unread]);

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;

  return (
    <Screen title="Messages" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} />}>
      <PushCard />
      {data.length === 0 && <Empty icon={Bell} title="No messages yet" text="You hear from us here when something about a booking changes." />}
      {data.map((notice) => (
        <Pressable key={notice.id} disabled={!notice.link || notice.link === '/notices'} onPress={() => notice.link && router.push(screenFor(notice.link))} accessibilityRole={notice.link && notice.link !== '/notices' ? 'button' : 'text'} className={`mb-2.5 flex-row gap-3.5 rounded-[24px] p-4 active:opacity-70 ${notice.read_at ? 'bg-mist' : 'bg-brand-tint'}`} style={{ borderCurve: 'continuous' }}>
          <IconTile icon={ICONS[notice.kind] ?? Info} tint="bg-white" />
          <View className="flex-1">
            <View className="flex-row items-start gap-2">
              <Text className="flex-1 text-[16px] leading-[22px] font-bold text-ink">{notice.title}</Text>
              {!notice.read_at && <View className="mt-1.5 h-2.5 w-2.5 rounded-full bg-brand" accessibilityLabel="New" />}
            </View>
            <Text className="mt-0.5 text-[15px] leading-[21px] font-normal text-ink">{notice.body}</Text>
            <Text className="mt-1.5 text-[13px] leading-[17px] font-medium text-slate">{ago(notice.created_at)}</Text>
          </View>
        </Pressable>
      ))}
    </Screen>
  );
}
