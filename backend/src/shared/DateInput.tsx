'use client';

import { useState, type InputHTMLAttributes } from 'react';

/** Phones show nothing in an empty date field. There, the stylesheets write the text of `data-empty` into it. */
export function DateInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [empty, setEmpty] = useState(!props.defaultValue);
  return <input {...props} type="date" data-empty={empty ? 'Choose a date' : undefined} onChange={({ target }) => setEmpty(!target.value)} />;
}
