import { StyleSheet, Text, type TextProps } from 'react-native';
import { color } from '../theme';

/** All text uses the phone's own font: San Francisco on iPhone, Roboto on Android. */
export function Heading({ style, ...props }: TextProps) {
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} {...props} style={[styles.heading, style]} />;
}

/** The title above a group on a page. */
export function Section({ style, ...props }: TextProps) {
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} {...props} style={[styles.section, style]} />;
}

export function Body({ style, muted, ...props }: TextProps & { muted?: boolean }) {
  return <Text {...props} style={[styles.body, muted && styles.muted, style]} />;
}

export function Small({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.small, style]} />;
}

const styles = StyleSheet.create({
  heading: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.3, color: color.ink },
  section: { fontSize: 16, lineHeight: 21, fontWeight: '600', color: color.ink },
  body: { fontSize: 15.5, lineHeight: 22, color: color.ink },
  muted: { color: color.slate },
  small: { fontSize: 13.5, lineHeight: 18, color: color.slate },
});
