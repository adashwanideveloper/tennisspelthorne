import { router, useLocalSearchParams } from 'expo-router';
import { Mail } from '../icons';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Screen } from '../components/Screen';
import { api } from '../lib/api';
import { useForm } from '../lib/useForm';
import { email as emailCheck } from '../lib/validate';

export default function Forgot() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  const form = useForm({ email: email ?? '' }, { email: emailCheck });

  const save = () =>
    form.submit(async () => {
      const { resend_in } = await api<{ resend_in: number }>('POST', '/auth/forgot-password', form.values);
      router.push({ pathname: '/reset', params: { email: form.values.email.trim().toLowerCase(), wait: resend_in } });
    });

  return (
    <Screen title="Forgot your password?" intro="Enter your email and we will send you a code. If your child forgot theirs, set a new one on their profile." message={form.message}>
      <Field label="Email" icon={Mail} placeholder="name@example.com" {...form.field('email')} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} onSubmitEditing={save} returnKeyType="send" />
      <Button title="Send code" onPress={save} busy={form.busy} />
    </Screen>
  );
}
