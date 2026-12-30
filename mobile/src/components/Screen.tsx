import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, contentWidth } from '../theme';
import { Button } from './Button';
import { Body, Heading } from './Type';

/** Only the screen in front decides the colour of the clock and battery icons. */
export function ScreenStatusBar({ style }: { style: 'light' | 'dark' }) {
  return useIsFocused() ? <StatusBar style={style} /> : null;
}

/** A scrolling page that keeps the field being typed in above the keyboard. */
export function Screen({ title, intro, message, children, contentContainerStyle, ...props }: ScrollViewProps & { title?: string; intro?: ReactNode; message?: string | null }) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  // The save button is at the bottom of a long form, the reason it failed is at the top.
  useEffect(() => {
    if (message) scroll.current?.scrollTo({ y: 0, animated: true });
  }, [message]);

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      <ScreenStatusBar style="dark" />
      <ScrollView
        ref={scroll}
        style={styles.fill}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24, paddingLeft: insets.left + 18, paddingRight: insets.right + 18 }, contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        {...props}
      >
        {title && <Heading style={[styles.title, !intro && styles.alone]}>{title}</Heading>}
        {typeof intro === 'string' ? <Body muted style={styles.intro}>{intro}</Body> : intro}
        {message && <FormMessage text={message} />}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function FormMessage({ text }: { text: string }) {
  return (
    <View style={styles.message} accessibilityRole="alert">
      <Text style={styles.messageText}>{text}</Text>
    </View>
  );
}

export function Loading() {
  return <View style={styles.centre}><ActivityIndicator size="large" color={color.brand} accessibilityLabel="Loading" /></View>;
}

export function Problem({ message, retry, children }: { message: string; retry: () => void; children?: ReactNode }) {
  return (
    <View style={styles.centre}>
      <Heading style={styles.problem}>This did not load</Heading>
      <Body muted style={styles.problemText}>{message}</Body>
      <Button title="Try again" onPress={retry} style={styles.retry} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  content: { paddingTop: 6, width: '100%', maxWidth: contentWidth + 36, alignSelf: 'center' },
  title: { marginBottom: 6 },
  alone: { marginBottom: 16 },
  intro: { marginBottom: 18 },
  message: { backgroundColor: color.redTint, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginTop: 4, marginBottom: 14 },
  messageText: { color: '#93231C', fontSize: 15, lineHeight: 20 },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: color.bg },
  problem: { fontSize: 19, lineHeight: 24, textAlign: 'center' },
  problemText: { textAlign: 'center', marginTop: 6, marginBottom: 18, maxWidth: 320 },
  retry: { minWidth: 150 },
});
