import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '../lib/api';
import { pickPhoto, uploadPhoto } from '../lib/photo';
import { useForm } from '../lib/useForm';
import type { Gender, Named, Options, Player } from '../types';
import { genders, phone } from '../lib/format';
import { Button } from './Button';
import { Choice, DateField, Field, Pair } from './Field';
import { Avatar } from './Players';
import { Loading, Problem, Screen } from './Screen';
import { useToast } from './Toast';
import { Heading } from './Type';

/** Adds a child, or changes one when `player` is given. */
export function ChildForm({ player, lastName, onSaved }: { player?: Player; lastName?: string; onSaved: (player: Player) => void }) {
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

function Form({ player, lastName, onSaved, options }: { player?: Player; lastName?: string; onSaved: (player: Player) => void; options: Options }) {
  const toast = useToast();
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
  });

  const choose = async () => {
    try {
      const uri = await pickPhoto();
      if (uri) {
        setPhoto(uri);
        setRemovePhoto(false);
      }
    } catch {
      toast('This photo could not be opened. Please try another one.');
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
        toast('Saved, but the photo did not upload. Try it again from Edit.');
      }
      onSaved(saved);
    });

  // A sport or location that the club switched off stays available for a child who already has it.
  const withCurrent = <T extends Named>(list: T[], current?: Named | null) =>
    current && !list.some((item) => item.id === current.id) ? [...list, current as T] : list;

  const face = { id: player?.id ?? 0, first_name: form.values.first_name, last_name: form.values.last_name, photo_url: removePhoto ? null : (player?.photo_url ?? null) };
  const hasPhoto = !!photo || !!face.photo_url;

  return (
    <Screen title={player ? `Edit ${player.first_name}` : 'Add a child'} message={form.message}>
      <View style={styles.photo}>
        <Avatar player={face} size={84} localPhoto={photo} />
        <View style={styles.photoButtons}>
          <Button kind="plain" title={hasPhoto ? 'Change photo' : 'Add a photo (optional)'} onPress={choose} style={styles.photoButton} />
          {hasPhoto && <Button kind="danger" title="Remove photo" onPress={() => { setPhoto(null); setRemovePhoto(true); }} style={styles.photoButton} />}
        </View>
      </View>

      <Pair>
        <Field label="First name" {...form.field('first_name')} autoCapitalize="words" autoComplete="off" />
        <Field label="Last name" {...form.field('last_name')} autoCapitalize="words" autoComplete="off" />
      </Pair>
      <DateField label="Date of birth" value={form.values.date_of_birth} onChange={(iso) => form.set('date_of_birth', iso)} error={form.errors.date_of_birth} />
      <Choice label="Gender" options={(Object.keys(genders) as Gender[]).map((value) => ({ value, text: genders[value] }))} value={(form.values.gender as Gender) || null} onChange={(value) => form.set('gender', value)} error={form.errors.gender} />
      <Choice label="Sport" options={withCurrent(options.sports, player?.sport).map((sport) => ({ value: String(sport.id), text: sport.name }))} value={form.values.sport_id || null} onChange={(value) => form.set('sport_id', value)} error={form.errors.sport_id} />
      <Choice label="Training location" options={withCurrent(options.locations, player?.location).map((place) => ({ value: String(place.id), text: place.name, note: place.address }))} value={form.values.location_id || null} onChange={(value) => form.set('location_id', value)} error={form.errors.location_id} />
      <Field label="Playing experience" optional multiline {...form.field('experience')} hint="For example: school club for one year." />

      <Heading style={styles.section}>Emergency contact</Heading>
      <Field label="Name" {...form.field('emergency_name')} autoCapitalize="words" autoComplete="off" />
      <Field label="Phone" {...form.field('emergency_phone')} keyboardType="phone-pad" autoComplete="off" />
      <Field label="Relationship" optional {...form.field('emergency_relationship')} hint="For example: grandparent." />
      <Button title={player ? 'Save changes' : 'Add child'} onPress={save} busy={form.busy} style={styles.save} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, marginBottom: 16 },
  photoButtons: { flexShrink: 1, alignItems: 'flex-start' },
  photoButton: { minHeight: 44, paddingVertical: 8, paddingHorizontal: 12 },
  section: { fontSize: 20, lineHeight: 25, marginTop: 14, marginBottom: 12 },
  save: { marginTop: 8 },
});
