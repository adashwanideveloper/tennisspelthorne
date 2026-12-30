import { router } from 'expo-router';
import { Lock, LockKeyhole } from '../../icons';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useToast } from '../../components/Toast';
import { api } from '../../lib/api';
import { useForm } from '../../lib/useForm';

export default function ChangePassword() {
  const toast = useToast();
  const form = useForm({ current_password: '', password: '' });

  const save = () =>
    form.submit(async () => {
      await api('PUT', '/profile/password', form.values);
      toast('Password changed');
      router.back();
    });

  return (
    <Screen title="Change password" intro="Your other devices will be logged out." message={form.message}>
      <Field label="Current password" icon={LockKeyhole} password {...form.field('current_password')} autoComplete="current-password" textContentType="password" />
      <Field label="New password" icon={Lock} password {...form.field('password')} autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters." onSubmitEditing={save} />
      <Button title="Change password" onPress={save} busy={form.busy} />
    </Screen>
  );
}
