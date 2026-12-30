import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { color, font } from '../theme';
import { Button } from './Button';
import { FieldError } from './Field';

const LENGTH = 6;

/** One real text field with six boxes drawn behind it, so pasting and the iPhone's "From Mail" code both work. */
export function CodeInput({ value, onChange, error }: { value: string; onChange: (code: string) => void; error?: string }) {
  const [focused, setFocused] = useState(true);
  return (
    <View style={styles.wrap}>
      <View>
        <View style={styles.boxes} aria-hidden>
          {Array.from({ length: LENGTH }, (_, index) => (
            <View key={index} style={[styles.box, focused && index === Math.min(value.length, LENGTH - 1) && styles.active, !!error && styles.wrong]}>
              <Text style={styles.digit} allowFontScaling={false}>{value[index] ?? ''}</Text>
            </View>
          ))}
        </View>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, LENGTH))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          accessibilityLabel="6-digit code"
          accessibilityHint={error}
          caretHidden
          autoFocus
        />
      </View>
      <FieldError text={error} />
    </View>
  );
}

/** Counts down until the server allows another email. */
export function ResendButton({ wait, onResend }: { wait: number; onResend: () => Promise<number> }) {
  const [left, setLeft] = useState(wait);
  const [busy, setBusy] = useState(false);
  const readyAt = useRef(Date.now() + wait * 1000);

  useEffect(() => {
    // Measured from the clock, because timers stop while the parent is in their email app.
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((readyAt.current - Date.now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, []);

  const resend = async () => {
    setBusy(true);
    const seconds = await onResend().catch(() => 0);
    readyAt.current = Date.now() + seconds * 1000;
    setLeft(seconds);
    setBusy(false);
  };

  return <Button kind="plain" title={left > 0 ? `New code in ${left} seconds` : 'Send a new code'} disabled={left > 0} busy={busy} onPress={resend} />;
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 18 },
  boxes: { flexDirection: 'row', gap: 8 },
  box: { flex: 1, height: 62, borderRadius: 13, borderWidth: 1.5, borderColor: color.fieldLine, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' },
  active: { borderColor: color.court, backgroundColor: color.courtTint },
  wrong: { borderColor: color.red },
  digit: { fontFamily: font.heading, fontSize: 25, color: color.ink },
  input: { ...StyleSheet.absoluteFill, color: 'transparent', fontSize: 1, outlineStyle: 'none' } as object,
});
