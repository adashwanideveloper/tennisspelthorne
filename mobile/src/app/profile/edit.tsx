import { router } from 'expo-router';
import { Button } from '../../components/Button';
import { Field, Pair } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useToast } from '../../components/Toast';
import { Heading } from '../../components/Type';
import { api } from '../../lib/api';
import { phone } from '../../lib/format';
import { useParent } from '../../lib/session';
import { useForm } from '../../lib/useForm';
import type { ParentUser } from '../../types';

export default function EditProfile() {
  const { user, setUser } = useParent();
  const toast = useToast();
  const form = useForm({
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.pending_email ?? user.email,
    mobile: phone(user.mobile),
    telephone: phone(user.telephone),
    address_line_1: user.address_line_1 ?? '',
    address_line_2: user.address_line_2 ?? '',
    town: user.town ?? '',
    county: user.county ?? '',
    postcode: user.postcode ?? '',
  });

  const save = () =>
    form.submit(async () => {
      const body = Object.fromEntries(Object.entries(form.values).map(([key, value]) => [key, value.trim() || null]));
      const saved = await api<ParentUser>('PUT', '/profile', body);
      setUser(saved);
      toast('Profile saved');
      if (saved.pending_email) router.replace('/profile/email');
      else router.back();
    });

  return (
    <Screen title="Edit profile" message={form.message}>
      <Pair>
        <Field label="First name" {...form.field('first_name')} autoComplete="given-name" textContentType="givenName" autoCapitalize="words" />
        <Field label="Last name" {...form.field('last_name')} autoComplete="family-name" textContentType="familyName" autoCapitalize="words" />
      </Pair>
      <Field label="Email" {...form.field('email')} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} hint="We send a code to a new address before it replaces the old one." />
      <Field label="Mobile number" {...form.field('mobile')} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      <Field label="Telephone" optional {...form.field('telephone')} keyboardType="phone-pad" />
      <Heading style={{ fontSize: 20, lineHeight: 25, marginTop: 14, marginBottom: 12 }}>Address</Heading>
      <Field label="Address line 1" optional {...form.field('address_line_1')} autoComplete="address-line1" textContentType="streetAddressLine1" />
      <Field label="Address line 2" optional {...form.field('address_line_2')} autoComplete="address-line2" textContentType="streetAddressLine2" />
      <Field label="Town" optional {...form.field('town')} textContentType="addressCity" />
      <Pair>
        <Field label="County" optional {...form.field('county')} textContentType="addressState" />
        <Field label="Postcode" optional {...form.field('postcode')} autoComplete="postal-code" textContentType="postalCode" autoCapitalize="characters" autoCorrect={false} />
      </Pair>
      <Button title="Save changes" onPress={save} busy={form.busy} style={{ marginTop: 8 }} />
    </Screen>
  );
}
