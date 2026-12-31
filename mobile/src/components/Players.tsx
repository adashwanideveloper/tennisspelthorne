import { Image } from 'expo-image';
import { MapPin } from '../icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { siteUrl } from '../config';
import { initials } from '../lib/format';
import { passFor } from '../theme';
import type { Player } from '../types';

type Face = Pick<Player, 'id' | 'first_name' | 'last_name' | 'photo_url'>;

export function Avatar({ player, size, localPhoto, onPass }: { player: Face; size: number; localPhoto?: string | null; onPass?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  const uri = localPhoto ?? (player.photo_url && siteUrl(player.photo_url));
  const pass = passFor(player.id);
  return (
    <View className="items-center justify-center overflow-hidden" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: onPass ? pass.line : pass.fill }}>
      <Text className="font-bold" style={{ fontSize: size * 0.36, color: pass.text }} allowFontScaling={false} aria-hidden>{initials(player.first_name, player.last_name)}</Text>
      {uri && uri !== failed && <Image source={{ uri }} onError={() => setFailed(uri)} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />}
    </View>
  );
}

/** The seam of a tennis ball, partly outside the card. */
export function Ball({ ink }: { ink: string }) {
  return (
    <View className="absolute" style={{ right: -72, top: -84 }} aria-hidden>
      <Svg width={210} height={210} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={0.7}>
        <Circle cx="12" cy="12" r="11" />
        <Path d="M4 4.500c4 3.700 4 11.300 0 15M20 4.500c-4 3.700-4 11.300 0 15" />
      </Svg>
    </View>
  );
}

/** A child's club card, on the home screen and at the top of their profile. */
export function PlayerPass({ player, width, onPress }: { player: Player; width?: number; onPress?: () => void }) {
  const pass = passFor(player.id);
  const card = (
    <View className="min-h-[190px] justify-between overflow-hidden rounded-[28px] p-5" style={{ backgroundColor: pass.fill, borderCurve: 'continuous' }}>
      <Ball ink={pass.line} />
      <View className="flex-row items-center gap-3.5">
        <Avatar player={player} size={60} onPass />
        <View className="flex-1">
          <Text className="text-[21px] leading-[26px] font-bold tracking-[-0.3px]" style={{ color: pass.text }} numberOfLines={2} maxFontSizeMultiplier={1.3}>{player.name}</Text>
          <Text className="text-[15px] leading-[21px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>{[`Age ${player.age}`, player.sport?.name].filter(Boolean).join(' · ')}</Text>
        </View>
      </View>
      <View className="mt-6 flex-row items-end justify-between gap-3">
        <View>
          <Text className="text-[12px] leading-[16px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>Player ID</Text>
          <Text className="text-[17px] leading-[23px] font-semibold tracking-[0.4px]" style={{ color: pass.text }} selectable={!onPress} maxFontSizeMultiplier={1.3}>{player.code}</Text>
        </View>
        <View className="shrink flex-row items-center gap-1.5 pb-0.5">
          {player.is_active && player.location && <MapPin size={15} color={pass.text} strokeWidth={2.2} />}
          <Text className="shrink text-[14px] leading-[20px] font-medium" style={{ color: pass.text }} numberOfLines={2} maxFontSizeMultiplier={1.3}>{player.is_active ? player.location?.name : player.status}</Text>
        </View>
      </View>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={{ width }} className="active:opacity-90" accessibilityRole="button" accessibilityLabel={`${player.name}, age ${player.age}, ${player.code}`}>{card}</Pressable>
  ) : card;
}
