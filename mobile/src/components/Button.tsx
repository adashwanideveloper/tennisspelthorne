import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';
import { color } from '../theme';

const KINDS = {
  primary: { fill: color.brand, pressed: color.brandDeep, text: color.white, line: color.brand },
  outline: { fill: color.white, pressed: color.brandTint, text: color.brandDeep, line: color.fieldLine },
  plain: { fill: 'transparent', pressed: color.brandTint, text: color.brand, line: 'transparent' },
  danger: { fill: 'transparent', pressed: color.redTint, text: color.red, line: 'transparent' },
};

export function Button({ title, kind = 'primary', busy, small, style, ...props }: Omit<PressableProps, 'children' | 'style'> & { title: string; kind?: keyof typeof KINDS; busy?: boolean; small?: boolean; style?: object }) {
  const look = KINDS[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: !!busy, disabled: !!props.disabled }}
      hitSlop={small ? 6 : 0}
      {...props}
      disabled={busy || props.disabled}
      style={({ pressed }) => [styles.button, small && styles.small, { backgroundColor: pressed || busy ? look.pressed : look.fill, borderColor: pressed && kind === 'primary' ? look.pressed : look.line }, props.disabled && styles.disabled, style]}
    >
      {busy ? <ActivityIndicator color={look.text} /> : <Text style={[styles.text, small && styles.smallText, { color: look.text }]} maxFontSizeMultiplier={1.4}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 46, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 9 },
  small: { minHeight: 34, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 5 },
  text: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  smallText: { fontSize: 14.5 },
  disabled: { opacity: 0.45 },
});
