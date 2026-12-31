import { router } from 'expo-router';
import { FileText, Phone, ShieldCheck } from '../icons';
import { Button } from '../components/Button';
import { Field } from '../components/Field';
import { Group, LinkRow } from '../components/Rows';
import { Screen } from '../components/Screen';
import { api } from '../lib/api';
import { useParent } from '../lib/session';
import { useForm } from '../lib/useForm';
import { mobile, name } from '../lib/validate';
import type { User } from '../types';

/** Parents who never went through "Create account" see this once: the club added them, or they came with Google or Apple. */
export default function AcceptTerms() {
  const { user, setUser, logOut } = useParent();
  // Google and Apple do not tell us everything the club needs.
  const missing = { last_name: !user.last_name, mobile: !user.mobile };
  const form = useForm({ last_name: '', mobile: '' }, { ...(missing.last_name && { last_name: name('last name') }), ...(missing.mobile && { mobile }) });
  const save = () =>
    form.submit(async () => {
      const { last_name, mobile: number } = form.values;
      setUser(await api<User>('POST', '/profile/accept-terms', { accept_terms: true, ...(missing.last_name && { last_name }), ...(missing.mobile && { mobile: number }) }));
    });

  return (
    <Screen title={`Welcome, ${user.first_name}`} intro={missing.mobile ? 'One last step before you start.' : 'The club has set up your account. Please read and accept these before you continue.'} message={form.message} top>
      {missing.last_name && <Field label="Last name" placeholder="Smith" {...form.field('last_name')} autoComplete="family-name" textContentType="familyName" autoCapitalize="words" />}
      {missing.mobile && <Field label="Mobile number" icon={Phone} placeholder="07700 900123" {...form.field('mobile')} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" hint="So the club can reach you during a session." />}
      <Group>
        <LinkRow icon={FileText} title="Terms and conditions" onPress={() => router.push('/page/terms')} />
        <LinkRow icon={ShieldCheck} title="Privacy policy" onPress={() => router.push('/page/privacy')} />
      </Group>
      <Button title="Accept and continue" busy={form.busy} onPress={save} />
      <Button title="Log out" kind="plain" onPress={logOut} className="mt-2" />
    </Screen>
  );
}
