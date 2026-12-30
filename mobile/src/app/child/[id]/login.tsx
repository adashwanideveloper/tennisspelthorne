import { router, useLocalSearchParams } from 'expo-router';
import { Dialog } from 'heroui-native/dialog';
import { IdCard, Lock } from '../../../icons';
import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '../../../components/Button';
import { Field } from '../../../components/Field';
import { Fact, Group } from '../../../components/Rows';
import { Loading, Screen } from '../../../components/Screen';
import { useToast } from '../../../components/Toast';
import { api } from '../../../lib/api';
import { useSession } from '../../../lib/session';
import { useForm } from '../../../lib/useForm';
import { newPassword } from '../../../lib/validate';
import type { Player } from '../../../types';

export default function ChildLogin() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { players, putPlayer } = useSession();
  const player = players?.find((item) => item.id === Number(id));
  const toast = useToast();
  const form = useForm({ password: '' }, { password: newPassword });
  // Switching off sends no password, so it has its own state.
  const off = useForm({});
  const [asking, setAsking] = useState(false);

  if (!player) return <Loading />;

  const save = () =>
    form.submit(async () => {
      putPlayer(await api<Player>('PUT', `/children/${id}/login`, form.values));
      toast(player.has_login ? 'Password changed' : `${player.first_name} can now log in`);
      router.back();
    });

  const switchOff = () => {
    setAsking(false);
    void off.submit(async () => {
      putPlayer(await api<Player>('DELETE', `/children/${id}/login`));
      toast('Login switched off');
      router.back();
    });
  };

  return (
    <Screen title={`${player.first_name}'s login`} intro={`${player.first_name} can see their own profile, but cannot change anything or see the rest of your account.`} message={form.message ?? off.message}>
      <Group><Fact icon={IdCard} label="Logs in with" value={player.code} /></Group>
      <Field label={player.has_login ? 'New password' : 'Password'} icon={Lock} password placeholder="Choose a password" {...form.field('password')} autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters. Do not use your own password." onSubmitEditing={save} />
      <Button title={player.has_login ? 'Change password' : 'Switch on login'} onPress={save} busy={form.busy} className="mt-2" />
      {player.has_login && <Button title="Switch off login" kind="danger" onPress={() => setAsking(true)} busy={off.busy} disabled={form.busy} className="mt-2" />}
      <Dialog isOpen={asking} onOpenChange={setAsking}>
        <Dialog.Portal>
          <Dialog.Overlay className="bg-ink/50" />
          <Dialog.Content className="w-full max-w-[420px] self-center rounded-[28px] bg-white p-6">
            <Dialog.Title className="text-[21px] leading-[27px] font-bold text-ink">Switch off login?</Dialog.Title>
            <Dialog.Description className="mt-2 text-[16px] leading-[23px] text-slate">{player.first_name} will be logged out and cannot log in again until you set a new password.</Dialog.Description>
            <View className="mt-6 gap-2">
              <Button title="Yes, switch off" onPress={switchOff} className="bg-danger" />
              <Button title="Keep it on" kind="soft" onPress={() => setAsking(false)} />
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </Screen>
  );
}
