import { Children, type ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { color, hairline, radius } from '../theme';
import { Icon } from './Icon';
import { Section } from './Type';

export function Group({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.wrap}>
      {(title || action) && <View style={styles.head}><Section>{title}</Section>{action}</View>}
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

export function LinkRow({ title, note, value, onPress }: { title: string; note?: string; value?: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.row, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={[title, value, note].filter(Boolean).join(', ')} onPress={onPress}>
      <View style={styles.flex}>
        <Text style={styles.linkTitle}>{title}</Text>
        {note && <Text style={styles.note}>{note}</Text>}
      </View>
      {value && <Text style={styles.price}>{value}</Text>}
      <Icon name="next" size={16} color={color.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { marginBottom: 20 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  group: { backgroundColor: color.white, borderRadius: radius, borderWidth: hairline, borderColor: color.fieldLine, overflow: 'hidden' },
  divided: { borderTopWidth: hairline, borderTopColor: color.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 46, paddingHorizontal: 14, paddingVertical: 11 },
  pressed: { backgroundColor: color.brandTint },
  label: { fontSize: 15, lineHeight: 20, color: color.slate, alignSelf: 'flex-start' },
  value: { flex: 1, textAlign: 'right', fontSize: 15, lineHeight: 20, color: color.ink },
  linkText: { color: color.brand, fontWeight: '500' },
  linkTitle: { fontSize: 15.5, lineHeight: 21, color: color.ink },
  note: { fontSize: 13.5, lineHeight: 18, color: color.slate, marginTop: 1 },
  price: { fontSize: 15, fontWeight: '600', color: color.ink },
});
