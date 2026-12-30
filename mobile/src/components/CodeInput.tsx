import { InputOTP } from 'heroui-native/input-otp';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { FieldError } from './Field';

const LENGTH = 6;

/** Six boxes over one real text field, so pasting and the iPhone's "From Mail" code both work. */
export function CodeInput({ value, onChange, error }: { value: string; onChange: (code: string) => void; error?: string }) {
  return (
    <View className="mb-6">
      <InputOTP
        variant="secondary"
        value={value}
        onChange={(text) => onChange(text.replace(/\D/g, '').slice(0, LENGTH))}
        maxLength={LENGTH}
        isInvalid={!!error}
        inputMode="numeric"
        textInputProps={{ accessibilityLabel: '6-digit code', accessibilityHint: error, autoFocus: true, ...(Platform.OS === 'web' && { style: [StyleSheet.absoluteFill, { opacity: 0 }] }) }}
        className="w-full"
      >
        <InputOTP.Group className="w-full gap-2.5">
          {Array.from({ length: LENGTH }, (_, index) => <InputOTP.Slot key={index} index={index} className={`h-[60px] w-auto flex-1 ${error ? 'border-[1.5px] border-danger' : ''}`} />)}
        </InputOTP.Group>
      </InputOTP>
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
