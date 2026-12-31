import { router } from 'expo-router';
import { Lock, LockKeyhole } from '../../icons';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { useSession } from '../../lib/session';
import { useForm } from '../../lib/useForm';
import { filled, newPassword } from '../../lib/validate';

export default function ChangePassword() {
  const toast = useToast();
  const { user, setUser } = useSession();
  // People who came with a code, Google or Apple have no password yet.
  const has = user?.role === 'player' || !!user?.has_password;
  const form = useForm({ current_password: '', password: '' }, { ...(has && { current_password: filled('Please fill in your current password.') }), password: newPassword });

  const save = () =>
    form.submit(async () => {
      await api('PUT', user?.role === 'coach' ? '/coach/password' : '/profile/password', has ? form.values : { password: form.values.password });
      if (user && user.role !== 'player') setUser({ ...user, has_password: true });
      toast(has ? 'Password changed' : 'Password set');
      router.back();
    });

  return (
    <Screen title={has ? 'Change password' : 'Set a password'} intro={has ? 'Your other devices will be logged out.' : 'Then you can also log in with your email and this password.'} message={form.message}>
      {has && <Field label="Current password" icon={LockKeyhole} password placeholder="Your password now" {...form.field('current_password')} autoComplete="current-password" textContentType="password" />}
      <Field label="New password" icon={Lock} password placeholder="Choose a new password" {...form.field('password')} autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters." onSubmitEditing={save} />
      <Button title={has ? 'Change password' : 'Set password'} onPress={save} busy={form.busy} />
    </Screen>
  );
}
