'use client';

import type { Named } from '@/shared/types';
import { useApi } from './api';

export type Option = [value: string, label: string];

const pairs = (list: Named[] = []) => list.map(({ id, name }): Option => [String(id), name]);

/** The names for filters and forms. Every user can load them, whatever the role includes. */
export function useChoices() {
  const { data } = useApi<{ data: Record<'sports' | 'locations', Named[]> }>('/choices');
  return { ready: !!data, sports: pairs(data?.data.sports), locations: pairs(data?.data.locations) };
}

/** What is switched off stays in the form of those who already have it. */
export const withCurrent = (options: Option[], current?: Named | null): Option[] => (current && !options.some(([key]) => key === String(current.id)) ? [...options, [String(current.id), current.name]] : options);
