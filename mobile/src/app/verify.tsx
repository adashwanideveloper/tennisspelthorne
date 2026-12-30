import { useLocalSearchParams } from 'expo-router';
import { Button } from '../components/Button';
import { CodeInput, ResendButton } from '../components/CodeInput';
import { Screen } from '../components/Screen';
import { useToast } from '../components/Toast';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { useForm } from '../lib/useForm';
import type { User } from '../types';

export default function Verify() {
  const { email, wait } = useLocalSearchParams<{ email: string; wait: string }>();
  const { logIn } = useSession();
  const toast = useToast();
  const form = useForm({ code: '' });

  const check = (code: string) =>
    form.submit(async () => {
      await logIn(await api<{ token: string; user: User }>('POST', '/auth/verify', { email, code }));
    });

  return (
    <Screen title="Check your email" intro={`We have sent a 6-digit code to ${email}. It works for 10 minutes.`} message={form.errors.code ? null : form.message}>
      <CodeInput
        value={form.values.code}
        error={form.errors.code}
        onChange={(code) => {
          form.set('code', code);
          if (code.length === 6 && code !== form.values.code) void check(code);
        }}
      />
      <Button title="Verify email" onPress={() => check(form.values.code)} busy={form.busy} disabled={form.values.code.length < 6} />
      <ResendButton
        wait={Number(wait) || 60}
        onResend={async () => {
          try {
            const { resend_in } = await api<{ resend_in: number }>('POST', '/auth/resend-code', { email });
            toast('New code sent');
            return resend_in;
          } catch (error) {
            toast((error as Error).message, 'bad');
            return 0;
          }
        }}
      />
    </Screen>
  );
}
