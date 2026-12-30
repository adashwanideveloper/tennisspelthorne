import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { CourtLines } from '../../components/Court';
import { PlayerCard } from '../../components/Players';
import { LinkRow, Group } from '../../components/Rows';
import { Loading, Problem, ScreenStatusBar } from '../../components/Screen';
import { Body, Heading } from '../../components/Type';
import { greeting } from '../../lib/format';
import { useParent } from '../../lib/session';
import { usePlayers } from '../../lib/usePlayers';
import { color, contentWidth, font } from '../../theme';

export default function Home() {
  const { user } = useParent();
  const { players, error, refreshing, onRefresh, retry } = usePlayers();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.page}>
      <ScreenStatusBar style="light" />
      <ScrollView contentContainerStyle={styles.grow} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.white} colors={[color.court]} progressViewOffset={insets.top} />}>
        <View style={styles.under} />
        <View style={[styles.head, { paddingTop: insets.top + 34 }]}>
          <CourtLines width={110} />
          <View style={styles.headText}>
            <Text style={styles.white}>{greeting()}</Text>
            <Heading style={styles.name}>{user.first_name}</Heading>
            <Text style={styles.white}>Parent ID {user.code}</Text>
          </View>
        </View>

        <View style={styles.content}>
          {user.pending_email && (
            <Group><LinkRow title="Confirm your new email" note={user.pending_email} onPress={() => router.push('/profile/email')} /></Group>
          )}
          {!players ? (
            error ? <Problem message={error} retry={retry} /> : <Loading />
          ) : players.length === 0 ? (
            <View style={styles.empty}>
              <Heading style={styles.title}>Who is playing?</Heading>
              <Body muted style={styles.emptyText}>Add your first child to give them their own player profile and Player ID.</Body>
              <Button title="Add a child" kind="ball" onPress={() => router.push('/child/new')} />
            </View>
          ) : (
            <>
              <View style={styles.titleRow}>
                <Heading style={styles.title}>Your players</Heading>
                <Pressable onPress={() => router.push('/child/new')} hitSlop={12} accessibilityRole="button"><Text style={styles.add}>Add child</Text></Pressable>
              </View>
              {players.map((player) => <PlayerCard key={player.id} player={player} onPress={() => router.push(`/child/${player.id}`)} />)}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  grow: { flexGrow: 1 },
  // Keeps the area above the header blue when the page is pulled down.
  under: { position: 'absolute', top: -600, left: 0, right: 0, height: 600, backgroundColor: color.court },
  head: { backgroundColor: color.court, overflow: 'hidden', paddingHorizontal: 20, paddingBottom: 26 },
  headText: { width: '100%', maxWidth: contentWidth - 40, alignSelf: 'center', paddingRight: 84 },
  white: { color: color.white, fontSize: 16, lineHeight: 22, fontWeight: '500' },
  name: { color: color.white, fontSize: 38, lineHeight: 44, marginTop: 2, marginBottom: 8 },
  content: { flex: 1, padding: 20, width: '100%', maxWidth: contentWidth, alignSelf: 'center' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 22, lineHeight: 27 },
  add: { fontFamily: font.label, fontSize: 16.5, color: color.courtDeep },
  empty: { backgroundColor: color.white, borderRadius: 20, padding: 22 },
  emptyText: { marginTop: 6, marginBottom: 20 },
});
