import { Stack } from 'expo-router';
import { Camera, ChevronLeft, Contact, HeartHandshake, Phone, Trash2, UserRound } from '../icons';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';
import { api } from '../lib/api';
import { genders, phone, wholePostcode } from '../lib/format';
import { pickPhoto, uploadPhoto } from '../lib/photo';
import { useForm } from '../lib/useForm';
import { birthday, filled, name, phoneNumber } from '../lib/validate';
import { color } from '../theme';
import type { Gender, Named, Options, Player } from '../types';
import { Button } from './Button';
import { Cards, DateField, Field, Pair, Pills, SportTiles } from './Field';
import { Avatar } from './Players';
import { Loading, Problem, Screen } from './Screen';
import { useToast } from './Toast';
import { Body, Heading, Section, Small } from './Type';

type Props = { player?: Player; lastName?: string; onSaved: (player: Player) => void };

/** Adds a child in three short steps, or changes one on a single page when `player` is given. */
export function ChildForm({ player, lastName, onSaved }: Props) {
  const [options, setOptions] = useState<Options | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoadError(null);
    api<Options>('GET', '/options').then(setOptions, (error: Error) => setLoadError(error.message));
  }, []);
  useEffect(load, [load]);

  if (loadError) return <Problem message={loadError} retry={load} />;
  return options ? <Form {...{ player, lastName, onSaved, options }} /> : <Loading />;
}

/** What each field needs. The server checks everything again. */
const CHECKS = {
  first_name: name('first name'),
  last_name: name('last name'),
  date_of_birth: birthday,
  gender: filled('Please choose a gender.'),
  sport_id: filled('Please choose a sport.'),
  location_id: filled('Please choose a location.'),
  emergency_name: name('name'),
  emergency_phone: phoneNumber,
};
type Checked = keyof typeof CHECKS;

const STEPS: { title: string; intro: string; needed: Checked[]; other: string[] }[] = [
  {
    title: 'Who is playing?',
    intro: 'Tell us about your child.',
    needed: ['first_name', 'last_name', 'date_of_birth', 'gender'],
    other: [],
  },
  { title: 'What do they play?', intro: 'You can change this later.', needed: ['sport_id', 'location_id'], other: ['experience'] },
  {
    title: 'Emergency contact',
    intro: 'Someone the coach can call during a session.',
    needed: ['emergency_name', 'emergency_phone'],
    other: ['emergency_relationship'],
  },
];
const stepOf = (field: string) => STEPS.findIndex((step) => [...step.needed, ...step.other].includes(field));

function Form({ player, lastName, onSaved, options }: Props & { options: Options }) {
  const toast = useToast();
  const [step, setStep] = useState(0);
  // A new child does not have an ID yet, so the photo waits here until the form is saved.
  const [photo, setPhoto] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const form = useForm({
    first_name: player?.first_name ?? '',
    last_name: player?.last_name ?? lastName ?? '',
    date_of_birth: player?.date_of_birth ?? '',
    gender: player?.gender ?? '',
    // With only one choice there is nothing to ask.
    sport_id: String(player?.sport?.id ?? (options.sports.length === 1 ? options.sports[0].id : '')),
    location_id: String(player?.location?.id ?? (options.locations.length === 1 ? options.locations[0].id : '')),
    experience: player?.experience ?? '',
    emergency_name: player?.emergency_name ?? '',
    emergency_phone: phone(player?.emergency_phone ?? null),
    emergency_relationship: player?.emergency_relationship ?? '',
  }, CHECKS);

  const choose = async () => {
    try {
      const uri = await pickPhoto();
      if (uri) {
        setPhoto(uri);
        setRemovePhoto(false);
      }
    } catch {
      toast('This photo could not be opened. Please try another one.', 'bad');
    }
  };

  const save = () =>
    form.submit(async () => {
      const body = Object.fromEntries(Object.entries(form.values).map(([key, value]) => [key, value.trim() || null]));
      let saved = await api<Player>(player ? 'PUT' : 'POST', player ? `/children/${player.id}` : '/children', body);
      try {
        if (photo) saved = await uploadPhoto(saved.id, photo);
        else if (removePhoto) saved = await api<Player>('DELETE', `/children/${saved.id}/photo`);
        toast(player ? 'Changes saved' : `${saved.first_name} added`);
      } catch {
        // The details are saved, so do not make the parent fill in the form again.
        toast('Saved, but the photo did not upload. Try it again from Edit.', 'bad');
      }
      onSaved(saved);
    });

  // A sport or location that the club switched off stays available for a child who already has it.
  const withCurrent = <T extends Named>(list: T[], current?: Named | null) =>
    current && !list.some((item) => item.id === current.id) ? [...list, current as T] : list;

  const face = { id: player?.id ?? 0, first_name: form.values.first_name, last_name: form.values.last_name, photo_url: removePhoto ? null : (player?.photo_url ?? null) };
  const hasPhoto = !!photo || !!face.photo_url;

  // The server can refuse something from an earlier step, for example a child who is already on the account.
  const refused = Object.keys(form.errors).join();
  useEffect(() => {
    const first = refused ? Math.min(...refused.split(',').map(stepOf).filter((index) => index >= 0)) : Infinity;
    if (first !== Infinity) setStep(first);
  }, [refused]);

  const next = () => {
    if (!form.check(STEPS[step].needed)) return;
    if (step < STEPS.length - 1) setStep(step + 1);
    else void save();
  };

  // Going back in the header or with Android's back button returns to the step before, so nothing typed is lost.
  const canGoBack = !player && step > 0;
  useEffect(() => {
    if (!canGoBack) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep((current) => current - 1);
      return true;
    });
    return () => listener.remove();
  }, [canGoBack]);

  const about = (
    <>
      <View className="mb-5 flex-row items-center gap-4">
        <Pressable onPress={choose} accessibilityRole="button" accessibilityLabel={hasPhoto ? 'Change photo' : 'Add a photo'} className="active:opacity-80">
          {hasPhoto || face.first_name ? <Avatar player={face} size={76} localPhoto={photo} /> : <View className="h-[76px] w-[76px] items-center justify-center rounded-full bg-brand-tint"><UserRound size={32} color={color.brand} strokeWidth={1.8} /></View>}
          <View className="absolute -bottom-0.5 -right-0.5 h-8 w-8 items-center justify-center rounded-full border-[3px] border-white bg-lime"><Camera size={14} color={color.ink} strokeWidth={2.3} /></View>
        </Pressable>
        <View className="min-w-0 flex-1 items-start">
          <Text className="text-[16px] leading-[21px] font-semibold text-ink">{hasPhoto ? 'Photo' : 'Photo (optional)'}</Text>
          <Small>For the club card and the coach.</Small>
          {hasPhoto && <Button kind="danger" small icon={Trash2} title="Remove photo" onPress={() => { setPhoto(null); setRemovePhoto(true); }} className="-ml-3.5 -mb-2" />}
        </View>
      </View>
      <Pair>
        <Field label="First name" placeholder="Anna" {...form.field('first_name')} autoCapitalize="words" autoComplete="off" />
        <Field label="Last name" placeholder="Smith" {...form.field('last_name')} autoCapitalize="words" autoComplete="off" />
      </Pair>
      <DateField label="Date of birth" value={form.values.date_of_birth} onChange={(iso) => form.set('date_of_birth', iso)} onBlur={() => form.leave('date_of_birth')} error={form.errors.date_of_birth} />
      <Pills label="Gender" options={(Object.keys(genders) as Gender[]).map((value) => ({ value, text: genders[value] }))} value={(form.values.gender as Gender) || null} onChange={(value) => form.set('gender', value)} error={form.errors.gender} />
    </>
  );
  const tennis = (
    <>
      <SportTiles label="Sport" options={withCurrent(options.sports, player?.sport).map((sport) => ({ value: String(sport.id), text: sport.name }))} value={form.values.sport_id || null} onChange={(value) => form.set('sport_id', value)} error={form.errors.sport_id} />
      <Cards label="Training location" options={withCurrent(options.locations, player?.location).map((place) => ({ value: String(place.id), text: place.name, note: place.address && wholePostcode(place.address) }))} value={form.values.location_id || null} onChange={(value) => form.set('location_id', value)} error={form.errors.location_id} />
      <Field label="Playing experience" optional multiline placeholder="For example: school club for one year" {...form.field('experience')} />
    </>
  );
  const emergency = (
    <>
      <Field label="Name" icon={Contact} placeholder="Full name" {...form.field('emergency_name')} autoCapitalize="words" autoComplete="off" />
      <Field label="Phone" icon={Phone} {...form.field('emergency_phone')} placeholder="07700 900123" keyboardType="phone-pad" autoComplete="off" />
      <Field label="Relationship" icon={HeartHandshake} optional placeholder="For example: grandparent" {...form.field('emergency_relationship')} />
    </>
  );

  if (player) {
    return (
      <Screen title={`Edit ${player.first_name}`} message={form.message}>
        {about}
        <Part title="Tennis">{tennis}</Part>
        <Part title="Emergency contact">{emergency}</Part>
        <Button title="Save changes" onPress={save} busy={form.busy} className="mt-2" />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          gestureEnabled: !canGoBack,
          headerBackVisible: !canGoBack,
          headerLeft: canGoBack ? () => <Pressable onPress={() => setStep(step - 1)} hitSlop={14} accessibilityRole="button" accessibilityLabel="Previous step" className="h-9 w-9 items-center justify-center"><ChevronLeft size={27} color={color.ink} strokeWidth={2.2} /></Pressable> : undefined,
        }}
      />
      {/* A new key starts each step at the top. */}
      <Screen key={step} message={form.message}>
        <View className="mb-5 mt-1 flex-row gap-2" accessible accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((item, index) => <View key={item.title} className={`h-1.5 flex-1 rounded-full ${index <= step ? 'bg-brand' : 'bg-line'}`} />)}
        </View>
        <Heading>{STEPS[step].title}</Heading>
        <Body muted className="mb-5 mt-1">{STEPS[step].intro}</Body>
        {[about, tennis, emergency][step]}
        <Button title={step === STEPS.length - 1 ? 'Add child' : 'Continue'} onPress={next} busy={form.busy} className="mt-2" />
      </Screen>
    </>
  );
}

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <View className="mt-3 border-t border-line pt-5"><Section className="mb-4 text-[19px] leading-[25px]">{title}</Section>{children}</View>
);
