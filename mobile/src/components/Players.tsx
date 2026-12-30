import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { siteUrl } from '../config';
import { initials } from '../lib/format';
import { color, tintFor } from '../theme';
import type { Player } from '../types';
import { Icon } from './Icon';
import { Small } from './Type';

type Face = Pick<Player, 'id' | 'first_name' | 'last_name' | 'photo_url'>;

export function Avatar({ player, size, localPhoto }: { player: Face; size: number; localPhoto?: string | null }) {
  const [failed, setFailed] = useState<string | null>(null);
  const uri = localPhoto ?? (player.photo_url && siteUrl(player.photo_url));
  const tint = tintFor(player.id);
  const round = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.avatar, round, { backgroundColor: tint.fill }]}>
      <Text style={{ fontWeight: '600', fontSize: size * 0.36, color: tint.text }} allowFontScaling={false} aria-hidden>{initials(player.first_name, player.last_name)}</Text>
      {uri && uri !== failed && <Image source={{ uri }} onError={() => setFailed(uri)} style={[StyleSheet.absoluteFill, round]} />}
    </View>
  );
}

export function PlayerRow({ player, onPress }: { player: Player; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${player.name}, age ${player.age}, ${player.code}`} style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.brandTint }]}>
      <Avatar player={player} size={42} />
      <View style={styles.flex}>
        <Text style={styles.name}>{player.name}</Text>
        <Small>{[`Age ${player.age}`, player.is_active ? player.location?.name : player.status].filter(Boolean).join(', ')}</Small>
      </View>
      <Icon name="next" size={16} color={color.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  name: { fontSize: 15.5, lineHeight: 21, fontWeight: '600', color: color.ink },
});
