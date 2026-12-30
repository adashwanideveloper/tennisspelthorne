import { router } from 'expo-router';
import { Lock, UserRound } from '../icons';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Screen } from '../components/Screen';
import { api, ApiError } from '../lib/api';
import { useSession } from '../lib/session';
import { useForm } from '../lib/useForm';
import { filled, isEmail, type Check } from '../lib/validate';
import type { User } from '../types';

const loginName: Check = (value) =>
  !value.trim() ? 'Please fill in your email or Player ID.' : isEmail(value) || /^ply-\d{1,}$/i.test(value.trim()) ? undefined : 'Enter an email, or a Player ID such as PLY-000123.';

export default function Login() {
  const { logIn, notice } = useSession();
  const form = useForm({ login: '', password: '' }, { login: loginName, password: filled('Please fill in your password.') });

  const save = () =>
    form.submit(async () => {
      try {
        await logIn(await api<{ token: string; user: User }>('POST', '/auth/login', form.values));
      } catch (error) {
        if (error instanceof ApiError && error.code === 'email_not_verified') {
          return router.push({ pathname: '/verify', params: { email: form.values.login.trim().toLowerCase(), wait: 60 } });
        }
        throw error;
      }
    });

  return (
    <Screen title="Welcome back" intro="Parents and coaches use their email. Children use their Player ID." message={form.message ?? notice}>
      <Field label="Email or Player ID" icon={UserRound} placeholder="name@example.com or PLY-000123" {...form.field('login')} keyboardType="email-address" autoComplete="username" textContentType="username" autoCapitalize="none" autoCorrect={false} />
      <Field label="Password" icon={Lock} password placeholder="Your password" {...form.field('password')} autoComplete="current-password" textContentType="password" onSubmitEditing={save} returnKeyType="go" />
      <Button title="Log in" onPress={save} busy={form.busy} className="mt-2" />
      <Button title="Forgot your password?" kind="plain" className="mt-2" onPress={() => router.push({ pathname: '/forgot', params: { email: form.values.login.includes('@') ? form.values.login : '' } })} />
    </Screen>
  );
}
