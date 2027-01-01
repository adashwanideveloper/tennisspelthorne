import { router } from 'expo-router';
import { House, Mail, Phone } from '../../icons';
import { Button } from '../../components/Button';
import { Field, Pair } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useToast } from '../../components/Toast';
import { Section } from '../../components/Type';
import { api } from '../../lib/api';
import { phone } from '../../lib/format';
import { useParent } from '../../lib/session';
import { useForm } from '../../lib/useForm';
import { email, mobile, name, optional, phoneNumber, postcode } from '../../lib/validate';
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
  }, { first_name: name('first name'), last_name: name('last name'), email, mobile, telephone: optional(phoneNumber), postcode: optional(postcode) });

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
        <Field label="First name" placeholder="Anna" {...form.field('first_name')} autoComplete="given-name" textContentType="givenName" autoCapitalize="words" />
        <Field label="Last name" placeholder="Smith" {...form.field('last_name')} autoComplete="family-name" textContentType="familyName" autoCapitalize="words" />
      </Pair>
      <Field label="Email" icon={Mail} placeholder="name@example.com" {...form.field('email')} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} hint="We send a code to a new address before it replaces the old one." />
      <Field label="Mobile number" icon={Phone} placeholder="07700 900123" {...form.field('mobile')} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      <Field label="Telephone" icon={Phone} optional placeholder="01784 555123" {...form.field('telephone')} keyboardType="phone-pad" />
      <Section className="mb-4 mt-3 text-[19px] leading-[25px]">Address</Section>
      <Field label="Address line 1" icon={House} optional placeholder="House number and street" {...form.field('address_line_1')} autoComplete="address-line1" textContentType="streetAddressLine1" />
      <Field label="Address line 2" optional placeholder="Flat or building" {...form.field('address_line_2')} autoComplete="address-line2" textContentType="streetAddressLine2" />
      <Field label="Town" optional placeholder="Ashford" {...form.field('town')} textContentType="addressCity" />
      <Pair>
        <Field label="County" optional placeholder="Surrey" {...form.field('county')} textContentType="addressState" />
        <Field label="Postcode" optional placeholder="TW15 3SJ" {...form.field('postcode')} autoComplete="postal-code" textContentType="postalCode" autoCapitalize="characters" autoCorrect={false} />
      </Pair>
      <Button title="Save changes" onPress={save} busy={form.busy} className="mt-2" />
    </Screen>
  );
}
