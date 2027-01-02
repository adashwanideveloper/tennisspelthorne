'use client';

import { createContext, useActionState, useContext, useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { DateInput } from '@/shared/DateInput';
import { problemWith } from '@/shared/validate';

/** What the server says about a form that was sent. `values` are the answers, so nobody has to type them again. */
export type Answer = { sent?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string | string[]> };

type Field = HTMLInputElement | HTMLTextAreaElement;
type Problems = Record<string, string>;

const Shown = createContext<{ errors: Problems; values: NonNullable<Answer['values']> }>({ errors: {}, values: {} });

const isField = (element: Element): element is Field => (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) && !!element.name;

/** What is wrong with a field, or with the group of ticks it belongs to. */
function problemOf(field: Field) {
  const group = field.closest<HTMLElement>('[data-needed]');
  return group ? (group.querySelector(':checked') ? null : group.dataset.needed!) : problemWith(field);
}

type Props = {
  action: (before: Answer, form: FormData) => Promise<Answer>;
  /** The address of this form. Browsers without JavaScript open it again after sending. */
  page: string;
  button: string;
  /** A short text under the button. */
  note: ReactNode;
  /** What is shown instead of the form once it has arrived. */
  thanks: ReactNode;
  /** Shown with the message for families who already have an account. */
  registered?: ReactNode;
  children: ReactNode;
};

/**
 * A form of the website. An answer is checked when somebody leaves the field, and all of them when the form is sent.
 * Without JavaScript the browser checks what it can, and the server checks everything in any case.
 */
export function Form({ action, page, button, note, thanks, registered, children }: Props) {
  const [answer, send, sending] = useActionState(action, {}, page);
  const [seen, setSeen] = useState(answer);
  const [errors, setErrors] = useState<Problems>(answer.errors ?? {});
  const box = useRef<HTMLDivElement>(null);

  if (answer !== seen) {
    setSeen(answer);
    setErrors(answer.errors ?? {});
  }

  const focusOn = (what: string) => requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(what)?.focus());
  const first = useRef(true);
  useEffect(() => {
    if (!first.current) focusOn(answer.errors && !answer.errors.registered ? '[aria-invalid=true]' : '[role]');
    first.current = false;
  }, [answer]);

  const check = ({ target }: FormEvent<HTMLFormElement>, typing: boolean) => {
    const field = target as Element;
    if (!isField(field)) return;
    const picks = field.type === 'checkbox' || field.type === 'radio';
    // While somebody is typing, a message only goes away. New ones come when they leave the field.
    if (picks ? !typing : typing ? !errors[field.name] : !field.value.trim()) return;
    const problem = problemOf(field);
    setErrors(({ [field.name]: _, ...others }) => (problem ? { ...others, [field.name]: problem } : others));
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const found: Problems = {};
    for (const field of event.currentTarget.elements) {
      const problem = isField(field) && problemOf(field);
      if (problem) found[field.name] ??= problem;
    }
    setErrors(found);
    if (Object.keys(found).length === 0) return;
    event.preventDefault();
    focusOn('[aria-invalid=true]');
  };

  return (
    <div ref={box}>
      {answer.sent ? <p className="notice good" role="status" tabIndex={-1}>{thanks}</p> : (
        <>
          {errors.registered && <div className="notice known" role="alert" tabIndex={-1}><p><strong>Welcome back!</strong> {errors.registered}</p>{registered}</div>}
          {answer.message && !errors.registered && <p className="notice bad" role="alert" tabIndex={-1}>{answer.message}</p>}
          <form action={send} onSubmit={onSubmit} onBlur={(event) => check(event, false)} onInput={(event) => check(event, true)} ref={(form) => { if (form) form.noValidate = true; }}>
            {/* People never see this field. Only automatic form fillers complete it. */}
            <p className="trap" aria-hidden="true"><label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" /></label></p>
            <Shown.Provider value={{ errors, values: answer.values ?? {} }}>{children}</Shown.Provider>
            <button className="button" disabled={sending}>{sending ? 'Sending' : button}</button>
            <p className="hint">{note}</p>
          </form>
        </>
      )}
    </div>
  );
}

function useAnswer(name: string) {
  const { errors, values } = useContext(Shown);
  return { error: errors[name], value: values[name] };
}

const Wrong = ({ name, text }: { name: string; text?: string }) => text && <p className="error" id={`${name}-error`}>{text}</p>;

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement>, 'name'> & {
  name: string;
  label: string;
  hint?: string;
  optional?: boolean;
  /** What to say when the browser finds the value wrong, for example a date. */
  wrong?: string;
};

export function Input({ name, label, hint, optional, wrong, type = 'text', defaultValue, ...more }: InputProps) {
  const { error, value } = useAnswer(name);
  const props = {
    id: name,
    name,
    required: !optional,
    defaultValue: typeof value === 'string' ? value : defaultValue,
    'data-wrong': wrong,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [error && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(' ') || undefined,
    autoComplete: 'off',
    ...more,
  };
  return (
    <div className="field">
      <label htmlFor={name}>{label}{optional && <> <span className="quiet">(optional)</span></>}</label>
      {type === 'textarea' ? <textarea rows={3} {...props} /> : type === 'date' ? <DateInput {...props} /> : <input type={type} {...props} />}
      {hint && <p className="hint" id={`${name}-hint`}>{hint}</p>}
      <Wrong name={name} text={error} />
    </div>
  );
}

type ChoicesProps = {
  name: string;
  label: string;
  options: readonly (readonly [value: string, label: string])[];
  /** Chosen from the start. */
  value?: string;
  /** With this text several answers can be ticked, and at least one is needed. */
  needed?: string;
  /** Three letters for each answer, for the days of a week. */
  short?: boolean;
};

/** A question with a few answers to pick from, as buttons in a row. */
export function Choices({ name, label, options, value: chosen, needed, short }: ChoicesProps) {
  const { error, value = chosen ?? [] } = useAnswer(name);
  return (
    <fieldset className="field" data-needed={needed}>
      <legend>{label}</legend>
      <div className={short ? 'choices short' : 'choices'}>
        {options.map(([key, text]) => (
          <label key={key}>
            <input type={needed ? 'checkbox' : 'radio'} name={name} value={key} defaultChecked={[value].flat().includes(key)} required={!needed} aria-label={short ? text : undefined} aria-invalid={error ? true : undefined} />
            <span>{short ? text.slice(0, 3) : text}</span>
          </label>
        ))}
      </div>
      <Wrong name={name} text={error} />
    </fieldset>
  );
}

export function Tick({ name, required, children }: { name: string; required?: boolean; children: ReactNode }) {
  const { error, value } = useAnswer(name);
  return (
    <>
      <label className="tick"><input type="checkbox" name={name} value="1" required={required} defaultChecked={value === '1'} aria-invalid={error ? true : undefined} /> <span>{children}</span></label>
      <Wrong name={name} text={error} />
    </>
  );
}
