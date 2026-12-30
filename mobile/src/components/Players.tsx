import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SERVER_URL } from '../config';
import { initials } from '../lib/format';
import { color, font, surface } from '../theme';
import type { Player } from '../types';
import { CourtLines } from './Court';
import { Body, Heading } from './Type';

type Face = Pick<Player, 'id' | 'first_name' | 'last_name' | 'photo_url'>;

/** `onCard` is for use on the child's own colour, where the circle has to be white. */
export function Avatar({ player, size, onCard, localPhoto }: { player: Face; size: number; onCard?: boolean; localPhoto?: string | null }) {
  const [failed, setFailed] = useState<string | null>(null);
  const uri = localPhoto ?? (player.photo_url && `${SERVER_URL}${player.photo_url}`);
  const tint = surface(player.id);
  const round = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={[styles.avatar, round, { backgroundColor: onCard ? color.white : tint }]}>
      <Text style={{ fontFamily: font.heading, fontSize: size * 0.34, color: onCard ? tint : color.white }} allowFontScaling={false} aria-hidden>{initials(player.first_name, player.last_name)}</Text>
      {uri && uri !== failed && <Image source={{ uri }} onError={() => setFailed(uri)} style={[StyleSheet.absoluteFill, round]} />}
    </View>
  );
}

export function PlayerCard({ player, onPress }: { player: Player; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={`${player.name}, age ${player.age}, ${player.status}`} style={({ pressed }) => [styles.card, { backgroundColor: surface(player.id) }, pressed && styles.pressed]}>
      <CourtLines width={104} />
      <View style={styles.cardText}>
        <Heading style={styles.name} numberOfLines={2}>{player.name}</Heading>
        <Text style={styles.white}>{[`Age ${player.age}`, player.location?.name].filter(Boolean).join(', ')}</Text>
      </View>
      <View style={styles.cardFoot}>
        <Text style={styles.code}>{player.code}</Text>
        {!player.is_active && <Text style={styles.code}>{player.status}</Text>}
      </View>
      <View style={styles.face}><Avatar player={player} size={64} onCard /></View>
    </Pressable>
  );
}

export function PlayerRow({ player, onPress }: { player: Player; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${player.name}, age ${player.age}, ${player.code}`} style={({ pressed }) => [styles.row, pressed && { backgroundColor: color.courtTint }]}>
      <Avatar player={player} size={52} />
      <View style={styles.flex}>
        <Text style={styles.rowName}>{player.name}</Text>
        <Body muted style={styles.small}>{player.code}, age {player.age}</Body>
        {!player.is_active && <Body muted style={styles.small}>{player.status}</Body>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  card: { borderRadius: 20, overflow: 'hidden', minHeight: 158, padding: 18, marginBottom: 12, justifyContent: 'space-between', gap: 20 },
  pressed: { opacity: 0.88 },
  cardText: { marginRight: 88 },
  name: { color: color.white, fontSize: 24, lineHeight: 28 },
  white: { color: color.white, fontSize: 16, lineHeight: 22, marginTop: 5 },
  cardFoot: { flexDirection: 'row', gap: 14 },
  code: { color: color.white, fontSize: 15, fontWeight: '600' },
  face: { position: 'absolute', right: 18, top: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 13 },
  rowName: { fontFamily: font.label, fontSize: 17.5, color: color.ink },
  small: { fontSize: 15, lineHeight: 21 },
});
