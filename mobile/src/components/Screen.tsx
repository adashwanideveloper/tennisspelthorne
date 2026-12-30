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
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }, contentContainerStyle]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        {...props}
      >
        {title && <Heading style={styles.title}>{title}</Heading>}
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
  return <View style={styles.centre}><ActivityIndicator size="large" color={color.court} accessibilityLabel="Loading" /></View>;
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
  content: { paddingHorizontal: 20, paddingTop: 8, width: '100%', maxWidth: contentWidth, alignSelf: 'center' },
  title: { marginBottom: 10 },
  intro: { marginBottom: 20 },
  message: { backgroundColor: '#FDECEA', borderRadius: 13, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 14 },
  messageText: { color: '#A3211A', fontSize: 16, lineHeight: 22, fontWeight: '500' },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: color.bg },
  problem: { fontSize: 24, lineHeight: 29, textAlign: 'center' },
  problemText: { textAlign: 'center', marginTop: 8, marginBottom: 22, maxWidth: 340 },
  retry: { minWidth: 180 },
});
