import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../../components/Button';
import { Marks } from '../../../components/Marks';
import { Fact, Group } from '../../../components/Rows';
import { Loading, Problem, Screen } from '../../../components/Screen';
import { BookingCard } from '../../../components/Sessions';
import { Body, Heading, Section, Small } from '../../../components/Type';
import { CalendarClock, Check, ChevronRight, MessageCircle, TicketCheck } from '../../../icons';
import { longDate } from '../../../lib/format';
import { useLoad } from '../../../lib/useLoad';
import { color } from '../../../theme';
import type { Journey, Stage } from '../../../types';

const STEP: Record<Stage, number> = { registered: 0, provisional: 1, offered: 2, closed: 2, member: 3, lapsed: 3 };

const TEXT: Record<Stage, (name: string) => [string, string]> = {
  registered: (name) => [`${name} is registered`, 'The next step is a trial, to meet the coach and try it out.'],
  provisional: (name) => [`${name} is a provisional member`, 'Enjoy the trial. After it, the coach writes a short assessment for you.'],
  offered: (name) => [`Well done, ${name}!`, 'The coach has approved the trial. Now choose a membership that fits.'],
  closed: () => ['Thank you for coming', 'We cannot offer a place at the moment. Please talk to us if you would like to try again.'],
  member: (name) => [`${name} is an active member`, 'You can book classes in the Book tab.'],
  lapsed: (name) => [`${name}'s membership has ended`, 'We would love to see you back. You can start again at any time.'],
};

/** From registration to membership, with the coach's assessment and the offer. */
export default function ChildJourney() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, reload } = useLoad<Journey>(`/children/${id}/journey`);
  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;

  const { stage, trial, assessment, offer } = data;
  const [title, text] = TEXT[stage](data.player.first_name);
  const steps = ['Registered', 'Trial', stage === 'closed' ? 'Closed' : 'Result', 'Member'];

  return (
    <Screen>
      <View className="mb-7 mt-1 flex-row" accessible accessibilityLabel={`Step ${STEP[stage] + 1} of 4, ${data.status}`}>
        {steps.map((step, index) => {
          const done = index < STEP[stage] || stage === 'member' || stage === 'lapsed';
          const now = index === STEP[stage];
          return (
            <View key={step} className="flex-1 items-center gap-2">
              <View className="w-full flex-row items-center">
                <View className={`h-[3px] flex-1 ${index === 0 ? 'bg-transparent' : index <= STEP[stage] ? 'bg-brand' : 'bg-line'}`} />
                <View className={`h-8 w-8 items-center justify-center rounded-full ${done ? 'bg-brand' : now ? 'bg-lime' : 'bg-line'}`}>
                  {done ? <Check size={17} color={color.white} strokeWidth={3} /> : <Text className="text-[14px] font-bold text-ink" allowFontScaling={false}>{index + 1}</Text>}
                </View>
                <View className={`h-[3px] flex-1 ${index === 3 ? 'bg-transparent' : index < STEP[stage] ? 'bg-brand' : 'bg-line'}`} />
              </View>
              <Text className={`text-[13px] leading-[17px] ${now ? 'font-bold text-ink' : 'font-medium text-slate'}`} maxFontSizeMultiplier={1.15}>{step}</Text>
            </View>
          );
        })}
      </View>
      <Heading className="mb-2">{title}</Heading>
      <Body muted className="mb-7">{text}</Body>

      {stage === 'registered' && <Button title="Find a trial" onPress={() => router.navigate(`/book?view=find&player=${id}`)} />}
      {trial && stage === 'provisional' && <BookingCard booking={trial} showPlayer={false} onPress={() => router.push(`/booking/${trial.id}`)} />}

      {offer && (
        <View className="mb-8">
          <Section className="mb-3">Your offer</Section>
          <Group>
            <Fact icon={Check} label="Training level" value={offer.level} />
            {offer.expires_on && <Fact icon={CalendarClock} label={offer.has_expired ? 'Ended on' : 'Valid until'} value={longDate(offer.expires_on)} />}
          </Group>
          {offer.has_expired ? (
            <>
              <Body muted className="mb-4">This offer has ended. The club can open it again for you.</Body>
              <Button title="Contact the club" kind="soft" icon={MessageCircle} onPress={() => router.push('/page/contact')} />
            </>
          ) : (
            <>
              <Section className="mb-3">Choose a membership</Section>
              {offer.plans.map((plan) => (
                <Pressable key={plan.id} onPress={() => router.push(`/child/${id}/membership?plan=${plan.id}`)} accessibilityRole="button" accessibilityLabel={`${plan.name}, ${plan.price} ${plan.period}`} className="mb-2.5 flex-row items-center gap-3 rounded-[20px] bg-mist px-4 py-3.5 active:opacity-70" style={{ borderCurve: 'continuous' }}>
                  <Text className="flex-1 text-[16px] leading-[22px] font-semibold text-ink">{plan.name}</Text>
                  <Text className="text-[16px] leading-[22px] font-bold text-ink">{plan.price}<Text className="text-[13px] font-medium text-slate"> {plan.period}</Text></Text>
                  <ChevronRight size={20} color={color.faint} />
                </Pressable>
              ))}
              {offer.classes.length > 0 && (
                <View className="mt-5">
                <Group title={`Classes at ${offer.level.toLowerCase()} level`}>
                  {offer.classes.map((item) => <Fact key={item.id} icon={CalendarClock} label={`${item.name}, ${item.location}`} value={`${item.days}, ${item.times}`} />)}
                </Group>
                </View>
              )}
            </>
          )}
        </View>
      )}

      {assessment && (
        <View className="mb-8">
          <Section className="mb-3">What the coach says</Section>
          <Marks marks={assessment.marks} />
          <Body className="mt-5">{assessment.remarks}</Body>
          <Small className="mt-2">{[assessment.coach, longDate(assessment.date)].filter(Boolean).join(', ')}</Small>
        </View>
      )}
      {(stage === 'member' || stage === 'lapsed') && <Button title={stage === 'member' ? 'See the membership' : 'Start again'} kind="soft" icon={TicketCheck} onPress={() => router.push(`/child/${id}/membership`)} />}
      {stage === 'closed' && <Button title="Contact the club" kind="soft" icon={MessageCircle} onPress={() => router.push('/page/contact')} />}
    </Screen>
  );
}
