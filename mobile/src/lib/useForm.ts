import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform } from 'react-native';
import { ApiError } from './api';
import type { Check } from './validate';

const LOOK = 'Please check the highlighted fields.';

/**
 * Form values with their checks. A field is checked when the person leaves it and again on submit; its message
 * goes away while they correct it. The server checks everything once more and can add its own messages.
 */
export function useForm<T extends Record<string, string>>(initial: T, checks: Partial<Record<keyof T & string, Check>> = {}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const without = (name: string) => {
    const { [name]: _, ...rest } = errors;
    return rest;
  };

  const set = (name: keyof T & string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    if (!errors[name]) return;
    setErrors(without(name));
    if (Object.keys(errors).length === 1) setMessage(null);
  };

  const leave = (name: keyof T & string) => {
    // Nobody wants to be told off for a field they only looked at.
    if (!values[name].trim()) return;
    const problem = checks[name]?.(values[name], values);
    if (problem) setErrors({ ...errors, [name]: problem });
  };

  /** Props for a <Field>. */
  const field = (name: keyof T & string) => ({ value: values[name], error: errors[name], onChangeText: (text: string) => set(name, text), onBlur: () => leave(name) });

  /** Checks the named fields, or all of them. Shows what is wrong and returns whether everything is fine. */
  const check = (names = Object.keys(checks) as (keyof T & string)[], extra: Record<string, string | undefined> = {}) => {
    const found = Object.fromEntries([...names.map((name) => [name, checks[name]?.(values[name], values)]), ...Object.entries(extra)].filter(([, problem]) => problem)) as Record<string, string>;
    const wrong = Object.keys(found).length > 0;
    setErrors(found);
    setMessage(wrong ? LOOK : null);
    if (wrong && Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    return !wrong;
  };

  /** `extra`: problems with answers that are not text, such as a box that must be ticked. */
  const submit = async (work: () => Promise<unknown>, extra?: Record<string, string | undefined>) => {
    if (busy || !check(undefined, extra)) return;
    setBusy(true);
    try {
      await work();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.fields);
        setMessage(error.message);
      } else {
        setMessage('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return { values, set, field, leave, errors, setErrors, check, message, busy, submit };
}
