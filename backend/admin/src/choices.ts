import { useApi } from './api';
import type { Named } from './types';

type Choices = Record<'sports' | 'locations' | 'coaches' | 'plans' | 'classes', Named[]>;
export type Option = [value: string, label: string];

const pairs = (list: Named[] = []) => list.map(({ id, name }): Option => [String(id), name]);

/** The names for filters and forms. Every user can load them, whatever the role includes. */
export function useChoices() {
  const { data } = useApi<{ data: Choices }>('/choices');
  const lists = data?.data;
  return {
    ready: !!lists,
    sports: pairs(lists?.sports),
    locations: pairs(lists?.locations),
    coaches: pairs(lists?.coaches),
    plans: pairs(lists?.plans),
    classes: pairs(lists?.classes),
  };
}

/** What is switched off stays in the form of those who already have it. */
export const withCurrent = (options: Option[], id?: number | null, name?: string | null): Option[] => (id && name && !options.some(([key]) => key === String(id)) ? [...options, [String(id), name]] : options);

export const LEVELS: Option[] = [['beginner', 'Beginner'], ['improver', 'Improver'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];
