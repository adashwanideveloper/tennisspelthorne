import { Children, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { color } from '../theme';
import { Icon } from './Icon';

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.wrap}>
      {title && <Text style={styles.title} accessibilityRole="header">{title}</Text>}
      <View style={styles.group}>
        {Children.toArray(children).map((child, index) => <View key={index} style={index > 0 && styles.divided}>{child}</View>)}
      </View>
    </View>
  );
}

/** A label and its value. With `href`, tapping calls, emails or opens the map. */
export function Fact({ label, value, href }: { label: string; value: string; href?: string }) {
  const content = (
    <>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, !!href && styles.linkText]} selectable={!href}>{value}</Text>
    </>
  );
  return href ? (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} accessibilityRole="link" accessibilityLabel={`${label}, ${value}`} onPress={() => Linking.openURL(href).catch(() => {})}>{content}</Pressable>
  ) : (
    <View style={styles.row} accessible accessibilityLabel={`${label}, ${value}`}>{content}</View>
  );
}

export function LinkRow({ title, note, onPress }: { title: string; note?: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={note ? `${title}, ${note}` : title} onPress={onPress}>
      <View style={styles.flex}>
        <Text style={styles.linkTitle}>{title}</Text>
        {note && <Text style={styles.note}>{note}</Text>}
      </View>
      <Icon name="next" size={18} color={color.fieldLine} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { marginBottom: 18 },
  title: { fontSize: 15, color: color.slate, fontWeight: '500', marginBottom: 8, marginLeft: 4 },
  group: { backgroundColor: color.white, borderRadius: 16, overflow: 'hidden' },
  divided: { borderTopWidth: 1, borderTopColor: color.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 52, paddingHorizontal: 16, paddingVertical: 13 },
  pressed: { backgroundColor: color.courtTint },
  label: { fontSize: 16.5, lineHeight: 22, color: color.slate, alignSelf: 'flex-start' },
  value: { flex: 1, textAlign: 'right', fontSize: 16.5, lineHeight: 22, color: color.ink },
  linkText: { color: color.courtDeep, fontWeight: '500' },
  linkTitle: { fontSize: 17, color: color.ink },
  note: { fontSize: 14.5, lineHeight: 20, color: color.slate, marginTop: 1 },
});
