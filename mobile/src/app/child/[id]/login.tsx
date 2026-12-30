import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button } from '../../../components/Button';
import { Field } from '../../../components/Field';
import { Fact, Group } from '../../../components/Rows';
import { Loading, Screen } from '../../../components/Screen';
import { useToast } from '../../../components/Toast';
import { Body } from '../../../components/Type';
import { api } from '../../../lib/api';
import { useSession } from '../../../lib/session';
import { useForm } from '../../../lib/useForm';
import type { Player } from '../../../types';

export default function ChildLogin() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { players, putPlayer } = useSession();
  const player = players?.find((item) => item.id === Number(id));
  const toast = useToast();
  const form = useForm({ password: '' });
  const [asking, setAsking] = useState(false);

  if (!player) return <Loading />;

  const save = () =>
    form.submit(async () => {
      putPlayer(await api<Player>('PUT', `/children/${id}/login`, form.values));
      toast(player.has_login ? 'Password changed' : `${player.first_name} can now log in`);
      router.back();
    });

  const switchOff = () =>
    form.submit(async () => {
      putPlayer(await api<Player>('DELETE', `/children/${id}/login`));
      toast('Login switched off');
      router.back();
    });

  return (
    <Screen
      title={`${player.first_name}'s login`}
      intro={`With this login ${player.first_name} can see their own profile, but cannot change anything or see the rest of your account.`}
      message={form.message}
    >
      <Group><Fact label="Logs in with" value={player.code} /></Group>
      <Field label={player.has_login ? 'New password' : 'Password'} password {...form.field('password')} autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters. Do not use your own password." onSubmitEditing={save} />
      <Button title={player.has_login ? 'Change password' : 'Switch on login'} onPress={save} busy={form.busy} />
      {player.has_login && !asking && <Button title="Switch off login" kind="danger" onPress={() => setAsking(true)} />}
      {asking && (
        <>
          <Body style={{ marginTop: 20 }}>{player.first_name} will be logged out and cannot log in again until you set a new password.</Body>
          <Button title="Yes, switch off" kind="danger" onPress={switchOff} busy={form.busy} />
          <Button title="Keep it on" kind="plain" onPress={() => setAsking(false)} />
        </>
      )}
    </Screen>
  );
}
