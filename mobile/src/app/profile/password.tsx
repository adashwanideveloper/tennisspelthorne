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
  const { user } = useSession();
  const form = useForm({ current_password: '', password: '' }, { current_password: filled('Please fill in your current password.'), password: newPassword });

  const save = () =>
    form.submit(async () => {
      await api('PUT', user?.role === 'coach' ? '/coach/password' : '/profile/password', form.values);
      toast('Password changed');
      router.back();
    });

  return (
    <Screen title="Change password" intro="Your other devices will be logged out." message={form.message}>
      <Field label="Current password" icon={LockKeyhole} password placeholder="Your password now" {...form.field('current_password')} autoComplete="current-password" textContentType="password" />
      <Field label="New password" icon={Lock} password placeholder="Choose a new password" {...form.field('password')} autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters." onSubmitEditing={save} />
      <Button title="Change password" onPress={save} busy={form.busy} />
    </Screen>
  );
}
