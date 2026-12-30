import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Button } from '../../../components/Button';
import { Confirm, Dialog } from '../../../components/Dialog';
import { Cards, Field, FieldError, Pills } from '../../../components/Field';
import { IconTile } from '../../../components/Icon';
import { Loading, Problem, Screen } from '../../../components/Screen';
import { tick, useToast } from '../../../components/Toast';
import { Body, Section, Small } from '../../../components/Type';
import { Camera, FileText, Paperclip, Plus, Trash2 } from '../../../icons';
import { api } from '../../../lib/api';
import { fileSize, pickDocument, pickMedia, uploadFile, type Picked } from '../../../lib/files';
import { shortDay } from '../../../lib/format';
import { useForm } from '../../../lib/useForm';
import { useLoad } from '../../../lib/useLoad';
import type { Check } from '../../../lib/validate';
import { openSite } from '../../../lib/website';
import { color } from '../../../theme';
import type { AssessmentFile, Mark, Roster, RosterBooking } from '../../../types';

const MARKS: [Mark, string][] = [['fitness', 'Fitness'], ['skill', 'Skill'], ['coordination', 'Coordination'], ['stamina', 'Stamina'], ['discipline', 'Discipline'], ['learning', 'Learning ability']];
const WORDS = ['Needs work', 'Developing', 'Good', 'Very good', 'Excellent'];
const LEVELS = [['beginner', 'Beginner'], ['improver', 'Improver'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']] as const;
const MAX_FILES = 6;

/** The coach's assessment of a trial: points, a few words, and the decision. */
export default function CoachResult() {
  const { id, session } = useLocalSearchParams<{ id: string; session: string }>();
  const { data, error, reload } = useLoad<Roster>(`/coach/sessions/${session}`);
  const booking = data?.bookings.find((item) => item.id === Number(id));
  if (!booking) return error || data ? <Problem message={error ?? 'This booking is no longer there.'} retry={reload} /> : <Loading />;
  return <ResultForm booking={booking} />;
}

const points = (label: string): Check => (value) => (value ? undefined : `Please give points for ${label.toLowerCase()}.`);
const CHECKS = {
  ...(Object.fromEntries(MARKS.map(([name, label]) => [name, points(label)])) as Record<Mark, Check>),
  remarks: ((value) => (!value.trim() ? 'Please write a few words for the family.' : value.trim().length < 10 ? 'Please write a little more, at least one sentence.' : undefined)) as Check,
  approved: ((value) => (value ? undefined : 'Please choose approved or not approved.')) as Check,
  level: ((value, all) => (all.approved === 'yes' && !value ? 'Please choose a training level.' : undefined)) as Check,
};

function ResultForm({ booking }: { booking: RosterBooking }) {
  const { player } = booking;
  const [saved, setSaved] = useState(booking.assessment);
  const [files, setFiles] = useState<AssessmentFile[]>(booking.assessment?.files ?? []);
  // New files wait here until the result is saved.
  const [waiting, setWaiting] = useState<Picked[]>([]);
  const [adding, setAdding] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState<AssessmentFile | null>(null);
  const toast = useToast();

  const form = useForm(
    {
      ...(Object.fromEntries(MARKS.map(([name]) => [name, saved ? String(saved[name]) : ''])) as Record<Mark, string>),
      remarks: saved?.remarks ?? '',
      approved: saved ? (saved.approved ? 'yes' : 'no') : '',
      level: saved?.level ?? '',
    },
    CHECKS,
  );
  const approved = form.values.approved === 'yes';

  const save = () =>
    form.submit(async () => {
      const { approved: _, level, ...rest } = form.values;
      const next = await api<RosterBooking>('PUT', `/coach/bookings/${booking.id}/assessment`, { ...rest, approved, level: approved ? level : null });
      setSaved(next.assessment);
      if (!(await send(waiting))) return;
      toast('Result saved');
      router.back();
    });

  /** Sends one file after the other. What fails stays in the list to try again. */
  const send = async (list: Picked[]) => {
    let left = list;
    setUploading(list.length > 0);
    try {
      for (const file of list) {
        const next = await uploadFile(booking.id, file);
        setFiles((current) => [...current, next]);
        left = left.filter((item) => item !== file);
        setWaiting(left);
      }
      return true;
    } catch (error) {
      toast(`The result is saved, but not the file. ${(error as Error).message}`, 'bad');
      return false;
    } finally {
      setUploading(false);
    }
  };

  const add = async (pick: () => Promise<Picked | null>) => {
    setAdding(false);
    try {
      const file = await pick();
      if (file) setWaiting((list) => [...list, file]);
    } catch (error) {
      toast((error as Error).message, 'bad');
    }
  };

  return (
    <Screen title={`${player.first_name}'s result`} intro={`${booking.session.name}, ${shortDay(booking.session.date)}. The family sees this in the app.`} message={form.message}>
      <Section className="mb-1">Points</Section>
      <Small className="mb-4">1 is {WORDS[0].toLowerCase()}, 5 is {WORDS[4].toLowerCase()}.</Small>
      {MARKS.map(([name, label]) => <Points key={name} label={label} value={Number(form.values[name])} error={form.errors[name]} onChange={(value) => form.set(name, String(value))} />)}

      <Field label="Remarks" placeholder="What went well, and what to work on next" {...form.field('remarks')} multiline maxLength={3000} />

      <Cards label="Result" value={form.values.approved || null} error={form.errors.approved} onChange={(value) => form.set('approved', value)} options={[{ value: 'yes', text: 'Approved', note: 'The family gets a membership offer.' }, { value: 'no', text: 'Not approved', note: 'The family sees your remarks, without an offer.' }]} />
      {approved && <Pills label="Training level" value={form.values.level || null} error={form.errors.level} onChange={(level) => form.set('level', level)} options={LEVELS.map(([value, text]) => ({ value, text }))} />}

      <Section className="mb-1 mt-2">Files</Section>
      <Small className="mb-3">Photos, videos or documents for the club. Families do not see them.</Small>
      {files.map((file) => <FileRow key={file.id} name={file.name} size={file.size} onOpen={() => openSite(file.url)} onRemove={() => setRemoving(file)} />)}
      {waiting.map((file) => <FileRow key={file.uri} name={file.name} size={file.size} note={uploading ? 'Sending' : 'Sent when you save'} busy={uploading} onRemove={() => setWaiting(waiting.filter((item) => item !== file))} />)}
      {files.length + waiting.length < MAX_FILES && <Button small kind="soft" title="Add a file" icon={Plus} onPress={() => setAdding(true)} disabled={form.busy} className="mt-1 self-start" />}

      <Button title={saved ? 'Save changes' : 'Save result'} onPress={save} busy={form.busy} className="mt-8" />

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add a file">
        <Body muted className="mb-5">Up to 50 MB each.</Body>
        <View className="gap-2.5">
          <Button title="Photo or video" kind="soft" icon={Camera} onPress={() => add(pickMedia)} />
          <Button title="Document" kind="soft" icon={FileText} onPress={() => add(pickDocument)} />
        </View>
      </Dialog>
      <Confirm
        open={!!removing}
        onClose={() => setRemoving(null)}
        title="Delete this file?"
        text={removing?.name ?? ''}
        action="Delete file"
        danger
        onConfirm={async () => {
          await api('DELETE', `/coach/files/${removing!.id}`);
          setFiles(files.filter((file) => file !== removing));
          setRemoving(null);
          toast('File deleted');
        }}
      />
    </Screen>
  );
}

function Points({ label, value, error, onChange }: { label: string; value: number; error?: string; onChange: (value: number) => void }) {
  return (
    <View className="mb-5" accessibilityRole="radiogroup" accessibilityLabel={label}>
      <View className="mb-2 flex-row items-baseline justify-between px-1">
        <Text className="text-[15px] leading-[20px] font-semibold text-ink">{label}</Text>
        {value > 0 && <Text className="text-[14px] leading-[19px] font-medium text-brand">{WORDS[value - 1]}</Text>}
      </View>
      <View className="flex-row gap-2">
        {[1, 2, 3, 4, 5].map((point) => {
          const on = point === value;
          return (
            <Pressable key={point} onPress={() => { tick(); onChange(point); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${label}: ${point}, ${WORDS[point - 1]}`} className={`h-[50px] flex-1 items-center justify-center rounded-[16px] active:opacity-70 ${on ? 'bg-brand' : point < value ? 'bg-brand-tint' : 'bg-mist'}`} style={{ borderCurve: 'continuous' }}>
              <Text className={`text-[18px] font-bold ${on ? 'text-white' : 'text-ink'}`} allowFontScaling={false}>{point}</Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError text={error} />
    </View>
  );
}

function FileRow({ name, size, note, busy, onOpen, onRemove }: { name: string; size: number | null; note?: string; busy?: boolean; onOpen?: () => void; onRemove: () => void }) {
  return (
    <View className="mb-2.5 flex-row items-center gap-3 rounded-[20px] bg-mist p-3" style={{ borderCurve: 'continuous' }}>
      <Pressable disabled={!onOpen} onPress={onOpen} accessibilityRole="button" accessibilityLabel={`Open ${name}`} className="min-w-0 flex-1 flex-row items-center gap-3 active:opacity-60">
        <IconTile icon={Paperclip} tint="bg-white" />
        <View className="min-w-0 flex-1">
          <Text className="text-[15px] leading-[21px] font-semibold text-ink" numberOfLines={1}>{name}</Text>
          <Text className="text-[13px] leading-[18px] font-normal text-slate">{[size && fileSize(size), note].filter(Boolean).join(', ')}</Text>
        </View>
      </Pressable>
      {busy ? <ActivityIndicator color={color.brand} /> : <Pressable onPress={onRemove} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Delete ${name}`} className="h-10 w-10 items-center justify-center active:opacity-60"><Trash2 size={20} color={color.slate} /></Pressable>}
    </View>
  );
}
