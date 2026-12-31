import { useEffect, useState } from 'react';
import { getApiUrl } from '../config';
import type { Options } from '../types';
import { api } from './api';

let kept: { from: string | null; options: Options } | null = null;

/** What the club offers: sports, locations, ways to log in and to pay. Asked once, and again after a change of server. */
export function useOptions() {
  const from = getApiUrl();
  const [options, setOptions] = useState(kept && kept.from === from ? kept.options : null);

  useEffect(() => {
    let current = true;
    api<Options>('GET', '/options').then((answer) => {
      kept = { from, options: answer };
      if (current) setOptions(answer);
    }, () => {});
    return () => {
      current = false;
    };
  }, [from]);

  return options;
}
