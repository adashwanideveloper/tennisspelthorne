import { Checkbox } from 'heroui-native/checkbox';
import { InputGroup } from 'heroui-native/input-group';
import { TextField } from 'heroui-native/text-field';
import { Check as CheckIcon, CalendarDays, Eye, EyeOff, type LucideIcon } from '../icons';
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View, type TextInputProps } from 'react-native';
import { age } from '../lib/format';
import { color } from '../theme';
import { SportIcon } from './Icon';
import { tick } from './Toast';

export function FieldError({ text }: { text?: string }) {
  return text ? <Text className="mt-1.5 px-1 text-[14px] leading-[19px] font-medium text-danger" accessibilityLiveRegion="polite">{text}</Text> : null;
}

/** `hidden`: a screen reader already hears the label from the field itself. */
const LabelText = ({ children, optional, hidden }: { children: string; optional?: boolean; hidden?: boolean }) => (
  <Text aria-hidden={hidden} className="mb-1.5 px-1 text-[15px] leading-[20px] font-semibold text-ink" maxFontSizeMultiplier={1.4}>{children}{optional && <Text className="font-normal text-slate"> (optional)</Text>}</Text>
);

type FieldProps = TextInputProps & { label: string; icon?: LucideIcon; error?: string; hint?: string; optional?: boolean; password?: boolean; suffix?: ReactNode };

/** Fields with several lines get no `icon`: an iPhone then writes the placeholder over it. */
export function Field({ label, icon: Icon, error, hint, optional, password, suffix, ...input }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const end = password ? (
    <Pressable onPress={() => setVisible(!visible)} accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'} className="-mr-3 h-11 w-11 items-center justify-center active:opacity-60">
      {visible ? <EyeOff size={20} color={color.slate} /> : <Eye size={20} color={color.slate} />}
    </Pressable>
  ) : suffix;

  return (
    <TextField isInvalid={!!error} className="mb-3.5 gap-0">
      <LabelText optional={optional} hidden>{label}</LabelText>
      <InputGroup>
        {Icon && <InputGroup.Prefix isDecorative className="pl-3.5 pr-2.5"><Icon size={19} color={error ? color.red : color.slate} strokeWidth={1.9} /></InputGroup.Prefix>}
        <InputGroup.Input
          variant="secondary"
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          className={`text-[16px] font-medium ${input.multiline ? 'min-h-[92px] py-3 leading-[23px] web:resize-none' : 'min-h-[50px]'} ${Icon ? '' : 'pl-3.5'} web:outline-none web:border-[1.5px] ${error ? 'web:border-danger' : 'web:border-transparent web:focus:border-accent'}`}
          {...(input.multiline ? { textAlignVertical: 'top' } : {})}
          {...(password ? { secureTextEntry: !visible, autoCapitalize: 'none', autoCorrect: false } : {})}
          {...input}
        />
        {end && <InputGroup.Suffix className="px-3.5">{end}</InputGroup.Suffix>}
      </InputGroup>
      {error ? <FieldError text={error} /> : hint ? <Text className="mt-1.5 px-1 text-[14px] leading-[19px] font-normal text-slate">{hint}</Text> : null}
    </TextField>
  );
}

/** Two short fields next to each other. */
export function Pair({ children }: { children: [ReactNode, ReactNode] }) {
  return <View className="flex-row gap-3"><View className="min-w-0 flex-1">{children[0]}</View><View className="min-w-0 flex-1">{children[1]}</View></View>;
}

const GAP = ' / ';

/** "5" becomes "05" at once, because no day starts with a 5. The same for months from 2. */
function dateDigits(text: string) {
  let digits = text.replace(/\D/g, '');
  if (Number(digits[0]) > 3) digits = `0${digits}`;
  if (digits.length > 2 && Number(digits[2]) > 1) digits = `${digits.slice(0, 2)}0${digits.slice(2)}`;
  return digits.slice(0, 8);
}

/** A birthday typed as 14 / 05 / 2018: quicker than scrolling a calendar back many years. */
export function DateField({ label, value, onChange, onBlur, error }: { label: string; value: string; onChange: (iso: string) => void; onBlur?: () => void; error?: string }) {
  const [digits, setDigits] = useState(() => value.split('-').reverse().join(''));

  const update = (text: string) => {
    const next = dateDigits(text);
    setDigits(next);
    // An unfinished date is sent as it is, so the server can say that it is not right.
    onChange(next ? `${next.slice(4).padStart(4, '0')}-${next.slice(2, 4).padStart(2, '0')}-${next.slice(0, 2).padStart(2, '0')}` : '');
  };

  const years = digits.length === 8 ? age(value) : null;
  return (
    <Field
      label={label}
      icon={CalendarDays}
      error={error}
      value={[digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join(GAP)}
      onChangeText={update}
      onBlur={onBlur}
      placeholder={`DD${GAP}MM${GAP}YYYY`}
      keyboardType="number-pad"
      autoComplete="off"
      maxLength={14}
      suffix={years !== null && !error ? <Text className="text-[14px] font-semibold text-brand">{years === 1 ? '1 year' : `${years} years`}</Text> : null}
    />
  );
}

type Option<T> = { value: T; text: string; note?: string | null };
type ChoiceProps<T> = { label: string; options: Option<T>[]; value: T | null; onChange: (value: T) => void; error?: string };

function ChoiceGroup<T>({ label, error, children, options, value, onChange }: Omit<ChoiceProps<T>, 'options'> & { options: Option<T>[]; children: (option: Option<T>, chosen: boolean) => { look: string; content: ReactNode } }) {
  return (
    <View className="mb-4" accessibilityRole="radiogroup" accessibilityLabel={label}>
      <LabelText>{label}</LabelText>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const chosen = option.value === value;
          const { look, content } = children(option, chosen);
          return (
            <Pressable key={String(option.value)} onPress={() => { tick(); onChange(option.value); }} accessibilityRole="radio" accessibilityState={{ checked: chosen }} accessibilityLabel={option.text} className={`active:opacity-80 ${look}`} style={{ borderCurve: 'continuous' }}>
              {content}
            </Pressable>
          );
        })}
      </View>
      <FieldError text={error} />
    </View>
  );
}

/** Short answers as pills. */
export function Pills<T extends string>(props: ChoiceProps<T>) {
  return (
    <ChoiceGroup {...props}>
      {(option, chosen) => ({
        look: `min-h-[42px] justify-center rounded-full px-4 ${chosen ? 'bg-brand' : 'bg-mist'}`,
        content: <Text className={`text-[15px] font-semibold ${chosen ? 'text-white' : 'text-ink'}`}>{option.text}</Text>,
      })}
    </ChoiceGroup>
  );
}

/** Sports as large tiles with a picture. */
export function SportTiles<T extends string>(props: ChoiceProps<T>) {
  return (
    <ChoiceGroup {...props}>
      {(option, chosen) => ({
        look: `min-w-[28%] grow basis-[28%] items-center gap-1.5 rounded-[18px] px-1.5 py-3 ${chosen ? 'bg-brand' : 'bg-mist'}`,
        content: (
          <>
            <SportIcon name={option.text} size={26} ink={chosen ? color.white : color.brand} />
            <Text className={`text-center text-[15px] font-semibold ${chosen ? 'text-white' : 'text-ink'}`} maxFontSizeMultiplier={1.2}>{option.text}</Text>
          </>
        ),
      })}
    </ChoiceGroup>
  );
}

/** Answers with an explanation, one under the other. */
export function Cards<T extends string>(props: ChoiceProps<T>) {
  return (
    <ChoiceGroup {...props}>
      {(option, chosen) => ({
        look: `w-full flex-row items-center gap-3 rounded-[18px] border-2 px-3.5 py-2.5 ${chosen ? 'border-brand bg-brand-tint' : 'border-mist bg-mist'}`,
        content: (
          <>
            <View className="flex-1">
              <Text className="text-[16px] leading-[22px] font-semibold text-ink">{option.text}</Text>
              {!!option.note && <Text className="text-[14px] leading-[19px] font-normal text-slate">{option.note}</Text>}
            </View>
            <Dot on={chosen} />
          </>
        ),
      })}
    </ChoiceGroup>
  );
}

/** The round mark at the end of a choice. */
export function Dot({ on }: { on: boolean }) {
  return <View className={`h-6 w-6 items-center justify-center rounded-full ${on ? 'bg-brand' : 'border-2 border-[#C9D3DC] bg-white'}`}>{on && <CheckIcon size={15} color={color.white} strokeWidth={3.2} />}</View>;
}

export function Check({ checked, onChange, error, children, label }: { checked: boolean; onChange: (checked: boolean) => void; error?: string; children: ReactNode; label: string }) {
  return (
    <View className="mb-5 mt-1">
      <View className="flex-row gap-3 px-1">
        <Checkbox variant="secondary" isSelected={checked} onSelectedChange={(on) => { tick(); onChange(on); }} isInvalid={!!error && !checked} hitSlop={12} accessibilityLabel={label} />
        <View className="flex-1">{children}</View>
      </View>
      <FieldError text={error} />
    </View>
  );
}
