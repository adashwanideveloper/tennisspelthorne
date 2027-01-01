import { Copy, Ellipsis, X, type LucideIcon } from 'lucide-react';
import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type SyntheticEvent, type TextareaHTMLAttributes, type ToggleEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api';
import { initials } from '../format';
import { problemWith } from '../validate';

const SURFACES = ['pass-blue', 'pass-lime', 'pass-navy'];

/** Each person keeps one court surface colour, the same one the app uses for a child. */
export function Avatar({ name, id, photo, size = '' }: { name: string; id: number; photo?: string | null; size?: 'large' | '' }) {
  const className = `avatar ${SURFACES[id % 3]} ${size}`;
  return photo ? <img className={className} src={photo} alt="" /> : <span className={className} aria-hidden="true">{initials(name)}</span>;
}

const OFF = ['Deactivated', 'Switched off', 'Cancelled', 'Closed', 'Journey Closed', 'Not Approved', 'Missed', 'Expired', 'Membership Expired', 'Refunded', 'Ended', 'Stopped', 'Taken back'];
const WAITING = ['Not verified', 'New', 'Payment to arrange', 'Not paid', 'Provisional Member', 'Membership Offered', 'Assessment Pending', 'Trial Place Reserved', 'Renewal due', 'Waiting for payment', 'Starts soon', 'Planned', 'Not finished'];
const BAD = ['Payment failed', 'Payment overdue', 'Failed'];

export function Status({ text }: { text: string }) {
  const tone = OFF.includes(text) ? 'off' : WAITING.includes(text) ? 'wait' : BAD.includes(text) ? 'bad' : 'on';
  return <span className={`status ${tone}`}>{text}</span>;
}

/* ---------- Page states ---------- */

export function Loading() {
  return <div className="loading" role="status">Loading</div>;
}

export function Problem({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="empty" role="alert">
      <h2>This page did not load</h2>
      <p>{message}</p>
      <button className="button" onClick={retry}>Try again</button>
    </div>
  );
}

/* ---------- Messages ---------- */

const ToastContext = createContext<(message: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={(message) => setToast({ message, key: Date.now() })}>
      {children}
      <div aria-live="polite">{toast && <div className="toast" key={toast.key}>{toast.message}</div>}</div>
    </ToastContext.Provider>
  );
}

/* ---------- Menus ---------- */

/** `onSelect` does something, `to` opens a page of the Admin Panel, `href` a page of the website. */
export type Action = { label: string; icon?: LucideIcon; danger?: boolean; onSelect?: () => void; to?: string; href?: string };

/** A button that opens a short list of actions. What the user may not do is passed as false and left out. */
export function Menu({ label, actions, children, className = 'icon-button' }: { label: string; actions: (Action | false | null | undefined)[]; children?: ReactNode; className?: string }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const shown = actions.filter((action) => !!action);

  if (shown.length === 0) return null;

  // The list lies on top of everything, so no panel cuts it off. It opens to the side that has room.
  const place = (event: ToggleEvent<HTMLDivElement>) => {
    if (event.newState !== 'open') return;
    const at = button.current!.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const below = at.bottom + shown.length * 44 + 30 < innerHeight;
    Object.assign(event.currentTarget.style, {
      top: below ? `${at.bottom + 6}px` : 'auto',
      bottom: below ? 'auto' : `${innerHeight - at.top + 6}px`,
      right: at.right > 240 ? `${width - at.right}px` : 'auto',
      left: at.right > 240 ? 'auto' : `${Math.max(8, at.left)}px`,
    });
  };

  return (
    <>
      <button ref={button} type="button" className={className} aria-label={label} popoverTarget={id}>{children ?? <Ellipsis size={20} aria-hidden="true" />}</button>
      <div id={id} popover="auto" className="popup" onBeforeToggle={place} onToggle={(event) => event.newState === 'open' && event.currentTarget.querySelector<HTMLElement>('a, button')?.focus()} onClick={(event) => event.currentTarget.hidePopover()}>
        {shown.map(({ label: text, icon: Icon, danger, onSelect, to, href }) => {
          const inside = <>{Icon && <Icon size={18} aria-hidden="true" />}{text}</>;
          if (to) return <Link key={text} to={to}>{inside}</Link>;
          if (href) return <a key={text} href={href} target="_blank" rel="noreferrer">{inside}</a>;
          return <button key={text} type="button" className={danger ? 'danger' : undefined} onClick={onSelect}>{inside}</button>;
        })}
      </div>
    </>
  );
}

/** An address that breaks before the @ where one line is too short for it. */
export function Email({ address, link }: { address: string; link?: boolean }) {
  const [name, host] = address.split(/(?=@)/);
  const text = <>{name}<wbr />{host}</>;
  return link ? <a href={`mailto:${address}`}>{text}</a> : text;
}

/** Something to copy: a link, a piece of code or a password. */
export function CopyText({ text, label }: { text: string; label: string }) {
  const toast = useToast();
  return (
    <div className="copy">
      <code tabIndex={0}>{text}</code>
      <button type="button" className="button small" onClick={() => navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast('Please mark the text and copy it yourself'))} aria-label={`Copy the ${label}`}><Copy size={16} aria-hidden="true" />Copy</button>
    </div>
  );
}

/* ---------- Dialogs ---------- */

function Dialog({ className, label, onClose, children }: { className: string; label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} className={className} aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      {children}
    </dialog>
  );
}

/** Asks before something that affects a person's access. */
export function Confirm({ title, text, action, danger, onConfirm, onClose }: { title: string; text: string; action: string; danger?: boolean; onConfirm: () => Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Dialog className="confirm" label={title} onClose={onClose}>
      <h2>{title}</h2>
      <p>{text}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="actions">
        <button className="button" onClick={onClose}>Cancel</button>
        <button className={`button ${danger ? 'danger' : 'primary'}`} onClick={confirm} disabled={busy}>{action}</button>
      </div>
    </Dialog>
  );
}

const FieldErrors = createContext<Record<string, string>>({});

type DrawerProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** The text of the button that saves. Without it there is only one to close. */
  save?: string;
  submit?: (values: Record<string, string | null>) => Promise<void>;
  /** Shows the fields, but nobody can change them: for roles that can only see them. */
  readOnly?: boolean;
  /** More room, for forms with a list of choices. */
  wide?: boolean;
};

/** The panel every add and edit form opens in. `submit` receives the form's values; empty ones become null. */
export function FormDrawer({ title, save, submit, onClose, wide, readOnly, children }: DrawerProps) {
  const saves = submit && save && !readOnly;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  const focusFirst = () => requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());

  // A field is checked when someone leaves it. Its message goes away while they correct it.
  const check = (event: SyntheticEvent, typing: boolean) => {
    const field = event.target as HTMLInputElement;
    if (!field.name || (typing ? !errors[field.name] : !field.value.trim())) return;
    const problem = problemWith(field);
    setErrors(({ [field.name]: _, ...rest }) => (problem ? { ...rest, [field.name]: problem } : rest));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!saves) return onClose();
    const fields = [...event.currentTarget.elements].filter((field) => 'validity' in field && !(field instanceof HTMLFieldSetElement)) as HTMLInputElement[];
    const found = Object.fromEntries(fields.map((field) => [field.name, problemWith(field)]).filter(([, problem]) => problem));
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setError(new ApiError('Please check the highlighted fields.', 422));
      return focusFirst();
    }
    const values = Object.fromEntries([...new FormData(event.currentTarget)].map(([key, value]) => [key, String(value).trim() || null]));
    setBusy(true);
    setError(null);
    try {
      await submit(values);
      onClose();
    } catch (e) {
      const problem = e instanceof ApiError ? e : new ApiError('Something went wrong. Please try again.', 0);
      setError(problem);
      setErrors(problem.fields);
      setBusy(false);
      focusFirst();
    }
  };

  return (
    <Dialog className={wide ? 'drawer large' : 'drawer'} label={title} onClose={onClose}>
      <form ref={form} onSubmit={onSubmit} onBlur={(event) => check(event, false)} onInput={(event) => check(event, true)} noValidate>
        <header>
          <h2>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={20} aria-hidden="true" /></button>
        </header>
        <div className="drawer-body">
          <FieldErrors.Provider value={errors}>{readOnly ? <fieldset className="bare" disabled>{children}</fieldset> : children}</FieldErrors.Provider>
        </div>
        <footer>
          {error && (error.status !== 422 || Object.keys(errors).length > 0) && <p className="form-error" role="alert">{error.message}</p>}
          <button type="button" className="button" onClick={onClose}>{saves ? 'Cancel' : 'Close'}</button>
          {saves && <button className="button primary" disabled={busy}>{busy ? 'Saving' : save}</button>}
        </footer>
      </form>
    </Dialog>
  );
}

/* ---------- Form fields ---------- */

type FieldProps = { label: string; name: string; hint?: string; error?: string; optional?: boolean };

function useField({ name, hint, error }: Pick<FieldProps, 'name' | 'hint' | 'error'>) {
  const id = useId();
  const errors = useContext(FieldErrors);
  const message = error ?? errors[name];
  return { id, message, props: { id, name, 'aria-invalid': message ? true : undefined, 'aria-describedby': message || hint ? `${id}-note` : undefined } as const };
}

function Wrap({ id, label, hint, message, optional, children }: { id: string; label: string; hint?: string; message?: string; optional?: boolean; children: ReactNode }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span> (optional)</span>}</label>
      {children}
      {(message || hint) && <p id={`${id}-note`} className={message ? 'field-error' : 'hint'}>{message ?? hint}</p>}
    </div>
  );
}

export function Input({ label, hint, error, optional, ...input }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const { id, message, props } = useField({ name: input.name, hint, error });
  return <Wrap {...{ id, label, hint, message, optional }}><input autoComplete="off" required={!optional} {...input} {...props} /></Wrap>;
}

export function TextArea({ label, hint, error, optional, ...input }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { id, message, props } = useField({ name: input.name, hint, error });
  return <Wrap {...{ id, label, hint, message, optional }}><textarea rows={3} required={!optional} {...input} {...props} /></Wrap>;
}

export function Select({ label, hint, error, optional, options, placeholder, ...input }: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { options: [string | number, string][]; placeholder?: string }) {
  const { id, message, props } = useField({ name: input.name, hint, error });
  return (
    <Wrap {...{ id, label, hint, message, optional }}>
      <select required={!optional} {...input} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </Wrap>
  );
}

/** A few options side by side. With `value` the page keeps the choice, otherwise the form does. */
export function Choice({ label, name, options, value, defaultValue, onChange }: { label: string; name: string; options: [string, string][]; value?: string; defaultValue?: string; onChange?: (value: string) => void }) {
  const { id, message } = useField({ name });
  return (
    <fieldset className="field choice" aria-describedby={message ? `${id}-note` : undefined}>
      <legend>{label}</legend>
      <div>
        {options.map(([key, text]) => (
          <label key={key}>
            <input type="radio" name={name} value={key} required aria-invalid={message ? true : undefined} {...(value === undefined ? { defaultChecked: defaultValue === key } : { checked: value === key, onChange: () => onChange?.(key) })} />
            <span>{text}</span>
          </label>
        ))}
      </div>
      {message && <p id={`${id}-note`} className="field-error">{message}</p>}
    </fieldset>
  );
}
