import { Image } from 'expo-image';
import { ChevronRight, MapPin } from '../icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { siteUrl } from '../config';
import { initials } from '../lib/format';
import { color, passFor } from '../theme';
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
    <View className="absolute" style={{ right: -58, top: -70 }} aria-hidden>
      <Svg width={170} height={170} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={0.7}>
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
    <View className="overflow-hidden rounded-[22px] p-4" style={{ backgroundColor: pass.fill, borderCurve: 'continuous' }}>
      <Ball ink={pass.line} />
      <View className="flex-row items-center gap-3">
        <Avatar player={player} size={48} onPass />
        <View className="min-w-0 flex-1">
          <Text className="text-[19px] leading-[24px] font-bold tracking-[-0.3px]" style={{ color: pass.text }} numberOfLines={2} maxFontSizeMultiplier={1.3}>{player.name}</Text>
          <Text className="text-[15px] leading-[20px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>{[`Age ${player.age}`, player.sport?.name].filter(Boolean).join(', ')}</Text>
        </View>
        {onPress && <ChevronRight size={20} color={pass.text} strokeWidth={2.2} />}
      </View>
      <View className="mt-3.5 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-t pt-2.5" style={{ borderColor: pass.line }}>
        <Text className="text-[14px] leading-[20px] font-semibold tracking-[0.2px]" style={{ color: pass.text }} selectable={!onPress} accessibilityLabel={`Player ID ${player.code}`} maxFontSizeMultiplier={1.3}>{player.code}</Text>
        <View className="shrink flex-row items-center gap-1">
          {player.is_active && player.location && <MapPin size={15} color={pass.text} strokeWidth={2.2} />}
          <Text className="shrink text-[14px] leading-[20px] font-medium" style={{ color: pass.text }} maxFontSizeMultiplier={1.3}>{player.is_active ? player.location?.name : player.status}</Text>
        </View>
      </View>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={{ width }} className="active:opacity-90" accessibilityRole="button" accessibilityLabel={`${player.name}, age ${player.age}, ${player.code}`}>{card}</Pressable>
  ) : card;
}

/** A child in a list, for example to choose who something is for. */
export function PlayerRow({ player, note, onPress }: { player: Player; note: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${player.name}, ${note}`} className="flex-row items-center gap-3 rounded-[20px] bg-mist p-3 active:opacity-70" style={{ borderCurve: 'continuous' }}>
      <Avatar player={player} size={42} />
      <View className="min-w-0 flex-1">
        <Text className="text-[16px] leading-[21px] font-bold text-ink">{player.name}</Text>
        <Text className="text-[14px] leading-[19px] font-normal text-slate">{note}</Text>
      </View>
      <ChevronRight size={18} color={color.faint} strokeWidth={2.2} />
    </Pressable>
  );
}
