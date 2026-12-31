import { router } from 'expo-router';
import { Lock, Mail, Phone } from '../icons';
import { useState } from 'react';
import { Text } from 'react-native';
import { Button } from '../components/Button';
import { Check, Field, Pair } from '../components/Field';
import { Screen } from '../components/Screen';
import { SocialButtons } from '../components/SocialButtons';
import { Body } from '../components/Type';
import { api } from '../lib/api';
import { useForm } from '../lib/useForm';
import { email, mobile, name, newPassword } from '../lib/validate';

const link = 'font-semibold text-brand';

export default function Register() {
  const form = useForm({ first_name: '', last_name: '', email: '', mobile: '', password: '' }, { first_name: name('first name'), last_name: name('last name'), email, mobile, password: newPassword });
  const [accepted, setAccepted] = useState(false);

  const save = () =>
    form.submit(async () => {
      const { email: address, resend_in } = await api<{ email: string; resend_in: number }>('POST', '/auth/register', { ...form.values, accept_terms: accepted });
      router.push({ pathname: '/verify', params: { email: address, wait: resend_in } });
    }, { accept_terms: accepted ? undefined : 'Please accept the terms and privacy policy.' });

  return (
    <Screen title="Create your account" intro="For the parent or guardian. You add your children next." message={form.message}>
      <Pair>
        <Field label="First name" placeholder="Anna" {...form.field('first_name')} autoComplete="given-name" textContentType="givenName" autoCapitalize="words" />
        <Field label="Last name" placeholder="Smith" {...form.field('last_name')} autoComplete="family-name" textContentType="familyName" autoCapitalize="words" />
      </Pair>
      <Field label="Email" icon={Mail} placeholder="name@example.com" {...form.field('email')} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} />
      <Field label="Mobile number" icon={Phone} placeholder="07700 900123" {...form.field('mobile')} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" />
      <Field label="Password" icon={Lock} password placeholder="Choose a password" {...form.field('password')} autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters." />
      <Check checked={accepted} onChange={setAccepted} error={accepted ? undefined : form.errors.accept_terms} label="I agree to the terms and privacy policy">
        <Body muted className="text-[15px] leading-[22px]">
          I agree to the <Text className={link} accessibilityRole="link" onPress={() => router.push('/page/terms')}>terms</Text> and <Text className={link} accessibilityRole="link" onPress={() => router.push('/page/privacy')}>privacy policy</Text>
        </Body>
      </Check>
      <Button title="Continue" onPress={save} busy={form.busy} />
      <SocialButtons />
    </Screen>
  );
}
