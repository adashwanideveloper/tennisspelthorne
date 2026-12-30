import { router } from 'expo-router';
import { Button } from '../../components/Button';
import { CodeInput } from '../../components/CodeInput';
import { Screen } from '../../components/Screen';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { useParent } from '../../lib/session';
import { useForm } from '../../lib/useForm';
import type { ParentUser } from '../../types';

export default function ConfirmEmail() {
  const { user, setUser } = useParent();
  const toast = useToast();
  const form = useForm({ code: '' });

  const check = () =>
    form.submit(async () => {
      setUser(await api<ParentUser>('POST', '/profile/verify-email', form.values));
      toast('Email changed');
      router.back();
    });

  return (
    <Screen title="Confirm your new email" intro={`We have sent a 6-digit code to ${user.pending_email}. Until you enter it, you keep logging in with ${user.email}.`} message={form.errors.code ? null : form.message}>
      <CodeInput value={form.values.code} error={form.errors.code} onChange={(code) => form.set('code', code)} />
      <Button title="Confirm email" onPress={check} busy={form.busy} disabled={form.values.code.length < 6} />
      <Button title="Change address or get a new code" kind="plain" className="mt-2" onPress={() => router.replace('/profile/edit')} />
    </Screen>
  );
}
