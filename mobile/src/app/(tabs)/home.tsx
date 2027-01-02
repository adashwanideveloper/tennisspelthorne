import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { router, type Href } from 'expo-router';
import { ArrowRight, Bell, CalendarClock, CreditCard, MailWarning, MessageCircle, Plus, TicketCheck, UserRoundPlus, type LucideIcon } from '../../icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { brand } from '../../brand';
import { Button } from '../../components/Button';
import { IconTile } from '../../components/Icon';
import { PlayerPass } from '../../components/Players';
import { PushCard } from '../../components/PushCard';
import { Group, LinkRow } from '../../components/Rows';
import { Columns, Loading, Problem, Screen } from '../../components/Screen';
import { BookingCard } from '../../components/Sessions';
import { Body, Heading, Section, Small } from '../../components/Type';
import { siteUrl } from '../../config';
import { greeting, shortDay } from '../../lib/format';
import { openLink } from '../../lib/links';
import { useParent } from '../../lib/session';
import { useFeatures, useOverview } from '../../lib/useFeatures';
import { useLayout } from '../../lib/useLayout';
import { usePlayers } from '../../lib/usePlayers';
import { color } from '../../theme';
import type { Banner, Overview, Player } from '../../types';

const addChild = () => router.push('/child/new');

export default function Home() {
  const { user } = useParent();
  const { players, error, refreshing, onRefresh, retry } = usePlayers();
  const { bookings, messages } = useFeatures();
  const { data: overview, reload } = useOverview();
  const { insets, wide } = useLayout();
  // The free trial is for a child who has not had one.
  const newcomer = players?.find((player) => player.is_active && player.stage === 'registered');

  return (
    <Screen tab wide refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void onRefresh(); void reload(); }} tintColor={color.brand} colors={[color.brand]} progressViewOffset={insets.top} />}>
      <View className="mb-5 flex-row items-center gap-3">
        <View className="min-w-0 flex-1">
          <Text className="text-[15px] leading-[20px] font-medium text-slate" maxFontSizeMultiplier={1.3}>{greeting()},</Text>
          <Heading numberOfLines={1}>{user.first_name}</Heading>
        </View>
        <Image source={brand.logo} style={{ height: 46, width: 46 * brand.logoShape }} contentFit="contain" accessibilityIgnoresInvertColors aria-hidden />
        {messages && <BellButton unread={overview?.unread ?? 0} />}
      </View>

      {user.pending_email && <Group><LinkRow icon={MailWarning} title="Confirm your new email" note={user.pending_email} onPress={() => router.push('/profile/email')} /></Group>}

      {!players ? (
        error ? <Problem message={error} retry={retry} /> : <Loading />
      ) : (
        <Columns>
          <>
            {overview?.offers.map((offer) => <OfferCard key={offer.player_id} offer={offer} />)}
            {overview && <Dues overview={overview} />}
            {players.length === 0 ? <NoPlayers /> : <Passes players={players} stacked={wide} />}
          </>
          <>
            <View className="mb-6 flex-row gap-2">
              {players.length > 0 && <Quick icon={UserRoundPlus} title="Add child" onPress={addChild} />}
              <Quick icon={CalendarClock} title="Coaching" onPress={() => router.push('/page/coaching')} />
              <Quick icon={TicketCheck} title="Plans" onPress={() => router.navigate('/membership')} />
              <Quick icon={MessageCircle} title="Contact" onPress={() => router.push('/page/contact')} />
            </View>
            {!!overview?.next.length && (
              <View className="mb-4">
                <View className="mb-0.5 flex-row items-center justify-between">
                  <Section>Next up</Section>
                  <Pressable onPress={() => router.navigate('/book?view=mine')} hitSlop={6} accessibilityRole="button" accessibilityLabel="All bookings" className="min-h-[40px] justify-center active:opacity-60"><Text className="text-[15px] font-semibold text-brand">All bookings</Text></Pressable>
                </View>
                {overview.next.slice(0, 2).map((booking) => <BookingCard key={booking.id} booking={booking} onPress={() => router.push(`/booking/${booking.id}`)} />)}
              </View>
            )}
            {messages && <PushCard quiet />}
            {overview && <Banners banners={overview.banners} />}
            {(players.length === 0 || newcomer) && <FreeSession player={newcomer} online={bookings} />}
          </>
        </Columns>
      )}
    </Screen>
  );
}

/** One child fills the width. More children can be swiped, and the next card looks around the corner. */
function Passes({ players, stacked }: { players: Player[]; stacked: boolean }) {
  const { room } = useLayout();
  const open = (player: Player) => router.push(`/child/${player.id}`);

  return (
    <View className="mb-6">
      <View className="mb-2.5 flex-row items-center justify-between">
        <Section>Your players</Section>
        <Small>{players.length === 1 ? '1 child' : `${players.length} children`}</Small>
      </View>
      {stacked || players.length === 1 ? (
        <View className="gap-3">{players.map((player) => <PlayerPass key={player.id} player={player} onPress={() => open(player)} />)}</View>
      ) : (
        <Swipe card={Math.min(room - 34, 360)}>{(width) => players.map((player) => <PlayerPass key={player.id} player={player} width={width} onPress={() => open(player)} />)}</Swipe>
      )}
    </View>
  );
}

/** Cards in one line that stops at each card. It runs to the edge of the screen. */
function Swipe({ card, children }: { card: number; children: (width: number) => ReactNode }) {
  const { edge } = useLayout();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={card + 12} snapToAlignment="start" style={{ marginHorizontal: -edge }} contentContainerStyle={{ gap: 12, paddingHorizontal: edge }}>
      {children(card)}
    </ScrollView>
  );
}

function BellButton({ unread }: { unread: number }) {
  return (
    <Pressable onPress={() => router.push('/notices')} accessibilityRole="button" accessibilityLabel={unread ? `Messages, ${unread} new` : 'Messages'} className="h-11 w-11 items-center justify-center rounded-full bg-mist active:opacity-60">
      <Bell size={21} color={color.ink} strokeWidth={2} />
      {unread > 0 && <View className="absolute -right-0.5 -top-0.5 min-w-[21px] items-center rounded-full border-2 border-white bg-danger px-1"><Text className="text-[12px] leading-[17px] font-bold text-white" allowFontScaling={false}>{unread > 9 ? '9+' : unread}</Text></View>}
    </Pressable>
  );
}

function OfferCard({ offer }: { offer: Overview['offers'][number] }) {
  return (
    <Pressable onPress={() => router.push(`/child/${offer.player_id}/result`)} accessibilityRole="button" accessibilityLabel={`Membership offer for ${offer.name}`} className="mb-6 flex-row items-center gap-3 rounded-[20px] bg-lime py-3 pl-4 pr-3 active:opacity-90" style={{ borderCurve: 'continuous' }}>
      <View className="min-w-0 flex-1">
        <Text className="text-[16px] leading-[21px] font-bold text-ink">{offer.name} has passed the trial</Text>
        <Text className="text-[14px] leading-[19px] font-medium text-ink">Choose a membership{offer.expires_on ? ` by ${shortDay(offer.expires_on)}` : ''}</Text>
      </View>
      <View className="h-10 w-10 items-center justify-center rounded-full bg-ink"><ArrowRight size={19} color={color.white} strokeWidth={2.4} /></View>
    </Pressable>
  );
}

/** Memberships that need money, and requests from the club. */
function Dues({ overview }: { overview: Overview }) {
  const late = overview.memberships.filter((membership) => !membership.cancelled && ['due', 'overdue'].includes(membership.state));
  if (late.length === 0 && overview.to_pay === 0) return null;
  const [first] = late;
  const [title, text, link]: [string, string, Href] = late.length === 1
    ? [first.state === 'overdue' ? `${first.player.first_name}'s payment is overdue` : `${first.player.first_name}'s membership ends soon`, `Renew the ${first.plan} for ${first.price}`, `/child/${first.player.id}/membership`]
    : late.length > 1 ? ['Memberships to renew', late.map((membership) => membership.player.first_name).join(' and '), '/membership']
    : [overview.to_pay === 1 ? 'A payment is waiting' : `${overview.to_pay} payments are waiting`, 'See what is open', '/payments'];

  return (
    <Pressable onPress={() => router.push(link)} accessibilityRole="button" accessibilityLabel={`${title}. ${text}`} className="mb-6 flex-row items-center gap-3 rounded-[20px] bg-[#FFF2D4] p-3 pr-4 active:opacity-80" style={{ borderCurve: 'continuous' }}>
      <IconTile icon={CreditCard} size={42} tint="bg-white" ink="#7A4B00" />
      <View className="min-w-0 flex-1">
        <Text className="text-[16px] leading-[21px] font-bold text-ink">{title}</Text>
        <Text className="text-[14px] leading-[19px] font-medium text-[#5E4310]">{text}</Text>
      </View>
      <ArrowRight size={19} color={color.ink} strokeWidth={2.4} />
    </Pressable>
  );
}

/** Pictures the club puts here in the Admin Panel. */
function Banners({ banners }: { banners: Banner[] }) {
  const { room, wide } = useLayout();
  if (banners.length === 0) return null;
  const column = wide ? (room - 32) / 2 : room;
  const list = (width: number) => banners.map((banner) => (
    <Pressable key={banner.id} disabled={!banner.link} onPress={() => banner.link && openLink(banner.link)} accessibilityRole={banner.link ? 'button' : 'text'} accessibilityLabel={[banner.title, banner.text].filter(Boolean).join('. ')} style={{ width, borderCurve: 'continuous' }} className="overflow-hidden rounded-[20px] bg-mist active:opacity-90">
      {banner.image_url && <Image source={{ uri: siteUrl(banner.image_url) }} style={{ width, height: width / 2 }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors aria-hidden />}
      <View className="flex-row items-center gap-3 px-4 py-3">
        <View className="min-w-0 flex-1">
          <Text className="text-[16px] leading-[21px] font-bold text-ink">{banner.title}</Text>
          {banner.text && <Text className="text-[14px] leading-[19px] font-normal text-slate">{banner.text}</Text>}
        </View>
        {banner.link && <ArrowRight size={19} color={color.brand} strokeWidth={2.4} />}
      </View>
    </Pressable>
  ));

  return (
    <View className="mb-6">
      <Section className="mb-2.5">From the club</Section>
      {wide || banners.length === 1 ? <View className="gap-3">{list(column)}</View> : <Swipe card={column - 34}>{list}</Swipe>}
    </View>
  );
}

function NoPlayers() {
  return (
    <View className="mb-6 rounded-[22px] bg-brand-tint p-5" style={{ borderCurve: 'continuous' }}>
      <IconTile icon={UserRoundPlus} size={46} tint="bg-white" />
      <Section className="mt-3.5 text-[20px] leading-[26px]">Who is playing?</Section>
      <Body muted className="mb-4 mt-1">Add your first child. They get their own card and Player ID.</Body>
      <Button title="Add a child" icon={Plus} onPress={addChild} />
    </View>
  );
}

function Quick({ icon, title, onPress }: { icon: LucideIcon; title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} className="min-w-0 flex-1 items-center gap-1.5 active:opacity-60">
      <IconTile icon={icon} size={52} />
      <Text className="text-center text-[14px] leading-[18px] font-semibold text-ink" numberOfLines={1} maxFontSizeMultiplier={1.1}>{title}</Text>
    </Pressable>
  );
}

/** Until trials can be booked in the app, the club finds a day on the phone. */
function FreeSession({ player, online }: { player?: Player; online: boolean }) {
  const open = () => (online ? router.navigate(player ? `/book?view=find&player=${player.id}` : '/book?view=find') : router.push('/page/contact'));
  return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel="Book a free trial" className="h-[200px] justify-end overflow-hidden rounded-[22px] bg-brand-tint p-2.5 active:opacity-90" style={{ borderCurve: 'continuous' }}>
      <Image source={require('../../../assets/free-session.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors aria-hidden />
      <View className="flex-row items-center gap-3 rounded-[16px] bg-white py-2.5 pl-3.5 pr-2.5" style={{ borderCurve: 'continuous' }}>
        <View className="min-w-0 flex-1">
          <Text className="text-[16px] leading-[21px] font-bold text-ink" maxFontSizeMultiplier={1.3}>Book a free trial</Text>
          <Text className="text-[14px] leading-[19px] font-normal text-slate" maxFontSizeMultiplier={1.3}>{online ? 'Meet the coach and try it out' : 'Call or write to us to find a day'}</Text>
        </View>
        <View className="h-10 w-10 items-center justify-center rounded-full bg-lime"><ArrowRight size={19} color={color.ink} strokeWidth={2.4} /></View>
      </View>
    </Pressable>
  );
}
