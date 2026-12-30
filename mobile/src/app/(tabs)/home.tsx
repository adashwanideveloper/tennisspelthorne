import { router } from 'expo-router';
import { Image, Linking, Pressable, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand } from '../../brand';
import { Button } from '../../components/Button';
import { PlayerRow } from '../../components/Players';
import { Group, LinkRow } from '../../components/Rows';
import { Loading, Problem, Screen } from '../../components/Screen';
import { Body, Heading, Section, Small } from '../../components/Type';
import { siteUrl } from '../../config';
import { greeting } from '../../lib/format';
import { useParent } from '../../lib/session';
import { usePlayers } from '../../lib/usePlayers';
import { color, contentWidth, hairline, radius, wideScreen } from '../../theme';

export default function Home() {
  const { user } = useParent();
  const { players, error, refreshing, onRefresh, retry } = usePlayers();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= wideScreen;

  return (
    <Screen
      contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 24, flexGrow: 1, maxWidth: wide ? 980 : contentWidth + 36 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} progressViewOffset={insets.top} />}
    >
      <View style={styles.brand}>
        <Image source={brand.logo} style={{ height: 34, width: 34 * brand.logoShape }} resizeMode="contain" accessibilityIgnoresInvertColors aria-hidden />
        <Text style={styles.club} numberOfLines={1}>{brand.shortName}</Text>
      </View>
      <Heading>{greeting()}, {user.first_name}</Heading>
      <Small style={styles.code}>Parent ID {user.code}</Small>

      {user.pending_email && (
        <Group><LinkRow title="Confirm your new email" note={user.pending_email} onPress={() => router.push('/profile/email')} /></Group>
      )}

      {!players ? (
        error ? <Problem message={error} retry={retry} /> : <Loading />
      ) : (
        <View style={wide && styles.columns}>
          <View style={wide && styles.column}>
            {players.length === 0 ? (
              <View style={styles.empty}>
                <Section>Who is playing?</Section>
                <Body muted style={styles.emptyText}>Add your first child to give them their own profile and Player ID.</Body>
                <Button title="Add a child" onPress={() => router.push('/child/new')} />
              </View>
            ) : (
              <Group title="Your players" action={<Button small kind="plain" title="Add child" onPress={() => router.push('/child/new')} style={styles.add} />}>
                {players.map((player) => <PlayerRow key={player.id} player={player} onPress={() => router.push(`/child/${player.id}`)} />)}
              </Group>
            )}
          </View>
          <View style={wide && styles.column}>
            <Pressable onPress={() => Linking.openURL(siteUrl('/group-coaching#free-session')).catch(() => {})} accessibilityRole="link" accessibilityLabel="Book a free session" style={({ pressed }) => [styles.free, pressed && styles.freePressed]}>
              <View style={styles.freeWords}>
                <Text style={styles.freeTitle}>Book a free session</Text>
                <Text style={styles.freeText}>Tots, juniors, adults and pickleball</Text>
              </View>
              <View style={styles.freeFrame} aria-hidden>
                <Image source={require('../../../assets/free-session.jpg')} style={styles.freePhoto} resizeMode="cover" accessibilityIgnoresInvertColors />
              </View>
            </Pressable>
            <Group title="At the club">
              <LinkRow title="Membership plans" note="Coaching and court access" onPress={() => router.navigate('/membership')} />
              <LinkRow title="Contact us" onPress={() => router.push('/page/contact')} />
            </Group>
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 18 },
  club: { flex: 1, fontSize: 14.5, fontWeight: '600', color: color.brandDeep },
  code: { marginTop: 1, marginBottom: 20 },
  add: { marginRight: -12, marginVertical: -7 },
  free: { flexDirection: 'row', backgroundColor: color.brand, borderRadius: radius, overflow: 'hidden', marginBottom: 20, minHeight: 84 },
  freePressed: { backgroundColor: color.brandDeep },
  freeWords: { flex: 1, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  freeTitle: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: color.white },
  freeText: { fontSize: 13.5, lineHeight: 18, color: color.white, marginTop: 2 },
  freeFrame: { width: 104, borderLeftWidth: 3, borderLeftColor: color.white },
  freePhoto: { position: 'absolute', width: '100%', height: '100%' },
  columns: { flexDirection: 'row', gap: 24, alignItems: 'flex-start' },
  column: { flex: 1 },
  empty: { backgroundColor: color.white, borderRadius: radius, borderWidth: hairline, borderColor: color.fieldLine, padding: 16, marginBottom: 20 },
  emptyText: { marginTop: 3, marginBottom: 14 },
});
