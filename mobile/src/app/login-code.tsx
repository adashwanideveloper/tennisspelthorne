import { router, useLocalSearchParams } from 'expo-router';
import { UserRound } from '../icons';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Screen } from '../components/Screen';
import { api } from '../lib/api';
import { useForm } from '../lib/useForm';
import { useOptions } from '../lib/useOptions';
import { isEmail, mobile, type Check } from '../lib/validate';

const emailOrMobile: Check = (value, all) =>
  !value.trim() ? 'Please fill in your email or mobile number.' : isEmail(value) || !mobile(value, all) ? undefined : 'Enter an email or a mobile number, for example 07700 900123.';

/** A code instead of a password. Families from the club's old system start here, because they have no password yet. */
export default function LoginCode() {
  const { login } = useLocalSearchParams<{ login?: string }>();
  const byText = useOptions()?.login?.mobile_code;
  const form = useForm({ login: login ?? '' }, { login: emailOrMobile });

  const send = () =>
    form.submit(async () => {
      const { resend_in, message } = await api<{ resend_in: number; message: string }>('POST', '/auth/login-code', form.values);
      router.push({ pathname: '/enter-code', params: { login: form.values.login.trim(), wait: resend_in, message } });
    });

  return (
    <Screen title="Log in with a code" intro={`Enter the email or mobile number of your account. ${byText ? 'We send the code by email or text message.' : 'We send the code to your email.'}`} message={form.message}>
      <Field label="Email or mobile number" icon={UserRound} placeholder="name@example.com" {...form.field('login')} keyboardType="email-address" autoComplete="username" textContentType="username" autoCapitalize="none" autoCorrect={false} onSubmitEditing={send} returnKeyType="send" />
      <Button title="Send code" onPress={send} busy={form.busy} />
    </Screen>
  );
}
