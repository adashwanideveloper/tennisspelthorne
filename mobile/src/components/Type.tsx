import { StyleSheet, Text, type TextProps } from 'react-native';
import { color, font } from '../theme';

/** Headings use the club's wide Archivo; everything else uses the phone's own font. */
export function Heading({ style, ...props }: TextProps) {
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} {...props} style={[styles.heading, style]} />;
}

export function Body({ style, muted, ...props }: TextProps & { muted?: boolean }) {
  return <Text {...props} style={[styles.body, muted && styles.muted, style]} />;
}

const styles = StyleSheet.create({
  heading: { fontFamily: font.heading, fontSize: 30, lineHeight: 35, letterSpacing: -0.5, color: color.ink },
  body: { fontSize: 17, lineHeight: 24, color: color.ink },
  muted: { color: color.slate },
});
