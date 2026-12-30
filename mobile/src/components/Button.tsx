import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native';
import { color, font } from '../theme';

const KINDS = {
  primary: { fill: color.court, pressed: color.courtDeep, text: color.white },
  ball: { fill: color.ball, pressed: color.ballDeep, text: color.ink },
  plain: { fill: 'transparent', pressed: color.courtTint, text: color.courtDeep },
  danger: { fill: 'transparent', pressed: '#FDECEA', text: color.red },
};

export function Button({ title, kind = 'primary', busy, style, ...props }: Omit<PressableProps, 'children' | 'style'> & { title: string; kind?: keyof typeof KINDS; busy?: boolean; style?: object }) {
  const look = KINDS[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: !!busy, disabled: !!props.disabled }}
      {...props}
      disabled={busy || props.disabled}
      style={({ pressed }) => [styles.button, { backgroundColor: pressed || busy ? look.pressed : look.fill }, props.disabled && styles.disabled, style]}
    >
      {busy ? <ActivityIndicator color={look.text} /> : <Text style={[styles.text, { color: look.text }]} maxFontSizeMultiplier={1.4}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  text: { fontFamily: font.label, fontSize: 17, textAlign: 'center' },
  disabled: { opacity: 0.5 },
});
