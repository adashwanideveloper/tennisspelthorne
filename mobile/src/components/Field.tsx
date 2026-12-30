import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { color, hairline } from '../theme';
import { Icon } from './Icon';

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
      <Text style={styles.label} onPress={() => ref.current?.focus()} accessible={false}>{label}{optional && <Text style={styles.optional}> (optional)</Text>}</Text>
      <View style={[styles.box, input.multiline && styles.tall, focused && styles.focused, !!error && styles.wrong]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error ?? hint}
          style={[styles.input, input.multiline && styles.multiline, style]}
          selectionColor={color.brand}
          cursorColor={color.brand}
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
    <View style={[styles.box, styles.part, !!error && styles.wrong, { flex: length === 4 ? 1.4 : 1 }]}>
      <TextInput ref={ref} style={styles.input} placeholder={name} placeholderTextColor={color.faint} value={parts[part]} onChangeText={(text) => update(part, text)} maxLength={length} keyboardType="number-pad" accessibilityLabel={`${label}, ${name}`} selectionColor={color.brand} cursorColor={color.brand} />
    </View>
  );

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.date}>{box('day', 'Day', 2)}{box('month', 'Month', 2, monthRef)}{box('year', 'Year', 4, yearRef)}</View>
      <FieldError text={error} />
    </View>
  );
}

/** Shows every option at once: short ones as small buttons in a row, ones with a note as a list. */
export function Choice<T extends string | number>({ label, options, value, onChange, error }: { label: string; options: { value: T; text: string; note?: string | null }[]; value: T | null; onChange: (value: T) => void; error?: string }) {
  const list = options.some((option) => option.note);
  return (
    <View style={styles.wrap} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      <View style={list ? [styles.list, !!error && styles.wrong] : styles.chips}>
        {options.map((option, index) => {
          const chosen = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              accessibilityLabel={option.text}
              style={({ pressed }) => (list ? [styles.option, index > 0 && styles.divided, pressed && styles.pressed] : [styles.chip, !!error && styles.wrong, pressed && styles.pressed, chosen && styles.chipOn])}
            >
              <View style={list && styles.flex}>
                <Text style={[styles.optionText, chosen && styles.chosen]}>{option.text}</Text>
                {!!option.note && <Text style={styles.note}>{option.note}</Text>}
              </View>
              {list && chosen && <Icon name="check" size={18} color={color.brand} />}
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
          {checked && <Icon name="check" size={15} color={color.white} />}
        </Pressable>
        <View style={styles.flex}>{children}</View>
      </View>
      <FieldError text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { marginBottom: 14 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '500', color: color.ink, marginBottom: 6 },
  optional: { fontWeight: '400', color: color.slate },
  // The border width never changes, so nothing moves when a field gets the focus.
  box: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.white, borderWidth: 1, borderColor: color.fieldLine, borderRadius: 10, paddingHorizontal: 12, minHeight: 46 },
  tall: { alignItems: 'flex-start', paddingVertical: 10 },
  part: { minWidth: 0 },
  focused: { borderColor: color.brand },
  wrong: { borderColor: color.red },
  input: { flex: 1, minWidth: 0, fontSize: 16, color: color.ink, padding: 0, minHeight: 24, outlineStyle: 'none' } as object,
  multiline: { minHeight: 64, textAlignVertical: 'top', lineHeight: 22 },
  show: { fontSize: 14, fontWeight: '600', color: color.brand },
  error: { color: color.red, fontSize: 13.5, lineHeight: 18, marginTop: 5 },
  hint: { color: color.slate, fontSize: 13.5, lineHeight: 18, marginTop: 5 },
  pair: { flexDirection: 'row', gap: 10 },
  half: { flex: 1, minWidth: 0 },
  date: { flexDirection: 'row', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: color.fieldLine, borderRadius: 10, backgroundColor: color.white, paddingHorizontal: 13, minHeight: 44, justifyContent: 'center' },
  chipOn: { borderColor: color.brand, backgroundColor: color.brandTint },
  list: { borderWidth: 1, borderColor: color.fieldLine, borderRadius: 10, overflow: 'hidden', backgroundColor: color.white },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 9, minHeight: 46 },
  divided: { borderTopWidth: hairline, borderTopColor: color.line },
  pressed: { backgroundColor: color.brandTint },
  optionText: { fontSize: 15, lineHeight: 20, color: color.ink },
  chosen: { fontWeight: '600', color: color.brandDeep },
  note: { fontSize: 13, lineHeight: 17, color: color.slate, marginTop: 1 },
  check: { flexDirection: 'row', gap: 11, paddingVertical: 4 },
  square: { width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: color.faint, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' },
  squareOn: { backgroundColor: color.brand, borderColor: color.brand },
});
