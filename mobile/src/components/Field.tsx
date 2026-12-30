import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { color, font } from '../theme';
import { Icon } from './Icon';
import { Body } from './Type';

export function FieldError({ text }: { text?: string }) {
  return text ? <Text style={styles.error} accessibilityLiveRegion="polite">{text}</Text> : null;
}

type InputRef = ComponentRef<typeof TextInput>;

type FieldProps = TextInputProps & { label: string; error?: string; hint?: string; optional?: boolean; password?: boolean };

export function Field({ label, error, hint, optional, password, style, ...input }: FieldProps) {
  const ref = useRef<InputRef>(null);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.wrap}>
      <Pressable onPress={() => ref.current?.focus()} accessible={false} style={[styles.box, focused && styles.focused, !!error && styles.wrong]}>
        <Text style={[styles.label, focused && { color: color.courtDeep }]}>{label}{optional ? ' (optional)' : ''}</Text>
        <View style={styles.line}>
          <TextInput
            ref={ref}
            accessibilityLabel={label}
            accessibilityHint={error ?? hint}
            style={[styles.input, input.multiline && styles.multiline, style]}
            selectionColor={color.court}
            cursorColor={color.court}
            {...(password ? { secureTextEntry: !visible, autoCapitalize: 'none', autoCorrect: false } : {})}
            {...input}
            onFocus={(event) => { setFocused(true); input.onFocus?.(event); }}
            onBlur={(event) => { setFocused(false); input.onBlur?.(event); }}
          />
          {password && (
            <Pressable onPress={() => setVisible(!visible)} hitSlop={12} accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'}>
              <Text style={styles.show}>{visible ? 'Hide' : 'Show'}</Text>
            </Pressable>
          )}
        </View>
      </Pressable>
      {error ? <FieldError text={error} /> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

/** Two short fields next to each other. */
export function Pair({ children }: { children: [ReactNode, ReactNode] }) {
  return <View style={styles.pair}><View style={styles.half}>{children[0]}</View><View style={styles.half}>{children[1]}</View></View>;
}

/** A birthday typed as day, month and year: quicker than scrolling a date wheel back many years. */
export function DateField({ label, value, onChange, error }: { label: string; value: string; onChange: (iso: string) => void; error?: string }) {
  const [parts, setParts] = useState(() => {
    const [year = '', month = '', day = ''] = value.split('-');
    return { day: day.replace(/^0/, ''), month: month.replace(/^0/, ''), year };
  });
  const monthRef = useRef<InputRef>(null);
  const yearRef = useRef<InputRef>(null);

  const update = (part: keyof typeof parts, text: string) => {
    const digits = text.replace(/\D/g, '');
    const next = { ...parts, [part]: digits };
    setParts(next);
    onChange(next.day || next.month || next.year ? `${next.year.padStart(4, '0')}-${next.month.padStart(2, '0')}-${next.day.padStart(2, '0')}` : '');
    if (part === 'day' && (digits.length === 2 || Number(digits) > 3)) monthRef.current?.focus();
    if (part === 'month' && (digits.length === 2 || Number(digits) > 1)) yearRef.current?.focus();
  };

  const box = (part: keyof typeof parts, name: string, length: number, ref?: typeof monthRef) => (
    <View style={[styles.box, !!error && styles.wrong, { flex: length === 4 ? 1.4 : 1 }]}>
      <Text style={styles.label}>{name}</Text>
      <TextInput ref={ref} style={styles.input} value={parts[part]} onChangeText={(text) => update(part, text)} maxLength={length} keyboardType="number-pad" accessibilityLabel={`${label}, ${name}`} selectionColor={color.court} cursorColor={color.court} />
    </View>
  );

  return (
    <View style={styles.wrap}>
      <Text style={styles.group}>{label}</Text>
      <View style={styles.date}>{box('day', 'Day', 2)}{box('month', 'Month', 2, monthRef)}{box('year', 'Year', 4, yearRef)}</View>
      <FieldError text={error} />
    </View>
  );
}

/** Shows every option at once, so nothing is hidden behind a menu. */
export function Choice<T extends string | number>({ label, options, value, onChange, error }: { label: string; options: { value: T; text: string; note?: string | null }[]; value: T | null; onChange: (value: T) => void; error?: string }) {
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.group}>{label}</Text>
      <View style={[styles.options, !!error && styles.wrong]}>
        {options.map((option, index) => {
          const chosen = option.value === value;
          return (
            <Pressable key={option.value} onPress={() => onChange(option.value)} accessibilityRole="radio" accessibilityState={{ checked: chosen }} accessibilityLabel={option.text} style={({ pressed }) => [styles.option, index > 0 && styles.divided, (pressed || chosen) && { backgroundColor: color.courtTint }]}>
              <View style={styles.flex}>
                <Body style={chosen && styles.chosen}>{option.text}</Body>
                {!!option.note && <Text style={styles.note}>{option.note}</Text>}
              </View>
              <View style={[styles.radio, chosen && styles.radioOn]}>{chosen && <View style={styles.dot} />}</View>
            </Pressable>
          );
        })}
      </View>
      <FieldError text={error} />
    </View>
  );
}

export function Check({ checked, onChange, error, children, label }: { checked: boolean; onChange: (checked: boolean) => void; error?: string; children: ReactNode; label: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.check}>
        <Pressable onPress={() => onChange(!checked)} hitSlop={12} accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label} style={[styles.square, checked && styles.squareOn, !!error && !checked && styles.wrong]}>
          {checked && <Icon name="check" size={17} color={color.white} />}
        </Pressable>
        <View style={styles.flex}>{children}</View>
      </View>
      <FieldError text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { marginBottom: 12 },
  // The border width never changes, so nothing moves when a field gets the focus.
  box: { backgroundColor: color.white, borderWidth: 1.5, borderColor: color.fieldLine, borderRadius: 13, paddingHorizontal: 14, paddingTop: 9, paddingBottom: 7, minHeight: 62 },
  focused: { borderColor: color.court },
  wrong: { borderColor: color.red },
  label: { fontSize: 13, lineHeight: 17, color: color.slate },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, fontSize: 17, color: color.ink, padding: 0, minHeight: 26, outlineStyle: 'none' } as object,
  multiline: { minHeight: 72, textAlignVertical: 'top', lineHeight: 23 },
  show: { fontFamily: font.label, fontSize: 15, color: color.courtDeep },
  error: { color: color.red, fontSize: 14.5, lineHeight: 20, marginTop: 5, marginHorizontal: 2 },
  hint: { color: color.slate, fontSize: 14.5, lineHeight: 20, marginTop: 5, marginHorizontal: 2 },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  date: { flexDirection: 'row', gap: 10 },
  group: { fontFamily: font.label, fontSize: 16, color: color.ink, marginTop: 8, marginBottom: 8 },
  options: { borderWidth: 1.5, borderColor: color.fieldLine, borderRadius: 13, overflow: 'hidden', backgroundColor: color.white },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, minHeight: 50 },
  divided: { borderTopWidth: 1, borderTopColor: color.line },
  chosen: { fontWeight: '600', color: color.courtDeep },
  note: { fontSize: 14, color: color.slate, marginTop: 1 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: color.fieldLine, alignItems: 'center', justifyContent: 'center', backgroundColor: color.white },
  radioOn: { borderColor: color.court, backgroundColor: color.court },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: color.white },
  check: { flexDirection: 'row', gap: 12, paddingVertical: 6 },
  square: { width: 26, height: 26, borderRadius: 8, borderWidth: 1.5, borderColor: color.fieldLine, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' },
  squareOn: { backgroundColor: color.court, borderColor: color.court },
});
