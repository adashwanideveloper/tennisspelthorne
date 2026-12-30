import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ArrowRight, CalendarClock, MailWarning, MessageCircle, Plus, TicketCheck, UserRoundPlus, type LucideIcon } from '../../icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brand';
import { Button } from '../../components/Button';
import { IconTile } from '../../components/Icon';
import { PlayerPass } from '../../components/Players';
import { Group, LinkRow } from '../../components/Rows';
import { Loading, Problem, Screen } from '../../components/Screen';
import { Body, Heading, Section, Small } from '../../components/Type';
import { greeting } from '../../lib/format';
import { useParent } from '../../lib/session';
import { usePlayers } from '../../lib/usePlayers';
import { openSite } from '../../lib/website';
import { color, contentWidth, wideScreen } from '../../theme';
import type { Player } from '../../types';

const addChild = () => router.push('/child/new');

export default function Home() {
  const { user } = useParent();
  const { players, error, refreshing, onRefresh, retry } = usePlayers();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= wideScreen;

  return (
    <Screen tab width={wide ? 980 : contentWidth} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} progressViewOffset={insets.top} />}>
      <View className="mb-7 flex-row items-center gap-4">
        <View className="flex-1">
          <Text className="text-[16px] leading-[22px] font-medium text-slate">{greeting()},</Text>
          <Heading numberOfLines={1}>{user.first_name}</Heading>
        </View>
        <Image source={brand.logo} style={{ height: 52, width: 52 * brand.logoShape }} contentFit="contain" accessibilityIgnoresInvertColors aria-hidden />
      </View>

      {user.pending_email && <Group><LinkRow icon={MailWarning} title="Confirm your new email" note={user.pending_email} onPress={() => router.push('/profile/email')} /></Group>}

      {!players ? (
        error ? <Problem message={error} retry={retry} /> : <Loading />
      ) : (
        <View className={wide ? 'flex-row items-start gap-8' : ''}>
          <View className={wide ? 'flex-1' : ''}>
            {players.length === 0 ? <NoPlayers /> : <Passes players={players} stacked={wide} />}
          </View>
          <View className={wide ? 'flex-1' : ''}>
            <View className="mb-8 flex-row gap-2.5">
              {players.length > 0 && <Quick icon={UserRoundPlus} title="Add child" onPress={addChild} />}
              <Quick icon={CalendarClock} title="Coaching" onPress={() => router.push('/page/coaching')} />
              <Quick icon={TicketCheck} title="Plans" onPress={() => router.navigate('/membership')} />
              <Quick icon={MessageCircle} title="Contact" onPress={() => router.push('/page/contact')} />
            </View>
            <FreeSession />
          </View>
        </View>
      )}
    </Screen>
  );
}

/** One child fills the width. More children can be swiped, and the next card looks around the corner. */
function Passes({ players, stacked }: { players: Player[]; stacked: boolean }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const room = Math.min(width - insets.left - insets.right - 40, contentWidth);
  const card = players.length > 1 ? Math.min(room - 34, 360) : room;
  const open = (player: Player) => router.push(`/child/${player.id}`);

  return (
    <View className="mb-8">
      <View className="mb-3 flex-row items-center justify-between">
        <Section>Your players</Section>
        <Small>{players.length === 1 ? '1 child' : `${players.length} children`}</Small>
      </View>
      {stacked ? (
        <View className="gap-3">{players.map((player) => <PlayerPass key={player.id} player={player} onPress={() => open(player)} />)}</View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={card + 12} snapToAlignment="start" className="-mx-5" contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
          {players.map((player) => <PlayerPass key={player.id} player={player} width={card} onPress={() => open(player)} />)}
        </ScrollView>
      )}
    </View>
  );
}

function NoPlayers() {
  return (
    <View className="mb-8 rounded-[28px] bg-brand-tint p-6" style={{ borderCurve: 'continuous' }}>
      <IconTile icon={UserRoundPlus} size={54} tint="bg-white" />
      <Section className="mt-5 text-[21px] leading-[27px]">Who is playing?</Section>
      <Body muted className="mb-5 mt-1">Add your first child. They get their own card and Player ID.</Body>
      <Button title="Add a child" icon={Plus} onPress={addChild} />
    </View>
  );
}

function Quick({ icon, title, onPress }: { icon: LucideIcon; title: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} className="min-w-0 flex-1 items-center gap-2 active:opacity-60">
      <IconTile icon={icon} size={60} />
      <Text className="text-center text-[13.5px] leading-[18px] font-semibold text-ink" numberOfLines={1} maxFontSizeMultiplier={1.2}>{title}</Text>
    </Pressable>
  );
}

function FreeSession() {
  return (
    <Pressable onPress={() => openSite('/group-coaching#free-session')} accessibilityRole="link" accessibilityLabel="Book a free session" className="h-[250px] justify-end overflow-hidden rounded-[28px] bg-brand-tint p-3 active:opacity-90" style={{ borderCurve: 'continuous' }}>
      <Image source={require('../../../assets/free-session.jpg')} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors aria-hidden />
      <View className="flex-row items-center gap-3 rounded-[20px] bg-white py-3 pl-4 pr-3" style={{ borderCurve: 'continuous' }}>
        <View className="flex-1">
          <Text className="text-[17px] leading-[23px] font-bold text-ink" maxFontSizeMultiplier={1.3}>Book a free session</Text>
          <Text className="text-[14px] leading-[19px] font-normal text-slate" maxFontSizeMultiplier={1.3}>Tots, juniors, adults and pickleball</Text>
        </View>
        <View className="h-11 w-11 items-center justify-center rounded-full bg-lime"><ArrowRight size={21} color={color.ink} strokeWidth={2.4} /></View>
      </View>
    </Pressable>
  );
}
