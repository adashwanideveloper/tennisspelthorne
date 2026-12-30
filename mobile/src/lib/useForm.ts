import { useState } from 'react';
import { ApiError } from './api';

/** Form values, the server's message for each field, and a submit that cannot run twice at once. */
export function useForm<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (name: keyof T & string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    const { [name]: _, ...rest } = errors;
    setErrors(rest);
    if (Object.keys(rest).length === 0) setMessage(null);
  };

  /** Props for a <Field>. */
  const field = (name: keyof T & string) => ({ value: values[name], error: errors[name], onChangeText: (text: string) => set(name, text) });

  const submit = async (work: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setErrors({});
    setMessage(null);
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

  return { values, set, field, errors, setErrors, message, busy, submit };
}
