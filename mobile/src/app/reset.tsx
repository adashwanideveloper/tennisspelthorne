import { useLocalSearchParams } from 'expo-router';
import { Lock } from '../icons';
import { Button } from '../components/Button';
import { CodeInput, ResendButton } from '../components/CodeInput';
import { Field } from '../components/Field';
import { Screen } from '../components/Screen';
import { useToast } from '../components/Toast';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { useForm } from '../lib/useForm';
import { newPassword } from '../lib/validate';
import type { User } from '../types';

export default function Reset() {
  const { email, wait } = useLocalSearchParams<{ email: string; wait: string }>();
  const { logIn } = useSession();
  const toast = useToast();
  const form = useForm({ code: '', password: '' }, { password: newPassword });

  const save = () =>
    form.submit(async () => {
      await logIn(await api<{ token: string; user: User }>('POST', '/auth/reset-password', { email, ...form.values }));
      toast('Password changed');
    });

  return (
    <Screen title="Choose a new password" intro={`If ${email} has an account, we have sent a 6-digit code to it.`} message={form.message}>
      <CodeInput value={form.values.code} error={form.errors.code} onChange={(code) => form.set('code', code)} />
      <Field label="New password" icon={Lock} password placeholder="Choose a new password" {...form.field('password')} autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters." onSubmitEditing={save} returnKeyType="go" />
      <Button title="Save and log in" onPress={save} busy={form.busy} disabled={form.values.code.length < 6} />
      <ResendButton
        wait={Number(wait) || 60}
        onResend={async () => {
          try {
            const { resend_in } = await api<{ resend_in: number }>('POST', '/auth/forgot-password', { email });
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
