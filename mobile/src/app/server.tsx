import { Redirect, router } from 'expo-router';
import { Server as ServerIcon } from '../icons';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Screen } from '../components/Screen';
import { useToast } from '../components/Toast';
import { apiUrlFrom, CAN_CHANGE_SERVER, getApiUrl, setApiUrl } from '../config';
import { ApiError } from '../lib/api';
import { serverStore } from '../lib/storage';
import { useForm } from '../lib/useForm';
import { filled } from '../lib/validate';

/** Test builds only: choose which backend the app talks to. */
export default function Server() {
  const toast = useToast();
  const form = useForm({ address: getApiUrl()?.replace(/\/api$/, '') ?? '' }, { address: filled('Please fill in the address.') });

  if (!CAN_CHANGE_SERVER) return <Redirect href="/" />;

  const save = () =>
    form.submit(async () => {
      const url = apiUrlFrom(form.values.address);
      if (!url) throw new ApiError('Please check the address.', 422, null, { address: 'For example: 192.168.1.20:8000' });
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 8000);
      const answer = await fetch(`${url}/health`, { signal: abort.signal, headers: { Accept: 'application/json', 'ngrok-skip-browser-warning': '1' } })
        .then((response) => response.json())
        .catch(() => null)
        .finally(() => clearTimeout(timer));
      if (answer?.status !== 'ok') throw new ApiError(`No answer from ${url}/health. Check that the backend is running and that this phone can open that address.`, 0);
      setApiUrl(url);
      await serverStore.set(url);
      toast('Connected');
      router.back();
    });

  return (
    <Screen title="Server address" intro="This is a test version. Enter the address of the backend, for example your laptop's IP address or your website." message={form.message}>
      <Field label="Address" icon={ServerIcon} {...form.field('address')} keyboardType="url" autoCapitalize="none" autoCorrect={false} autoComplete="off" placeholder="192.168.1.20:8000" onSubmitEditing={save} returnKeyType="go" />
      <Button title="Connect" onPress={save} busy={form.busy} />
    </Screen>
  );
}
