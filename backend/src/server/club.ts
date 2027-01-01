import type { AppLinks, Contact } from '@/shared/types';
import { Location, Page, PAGE_SLUGS, Plan, Setting, type PageSlug } from './models';

/** What the club shows on the website and in the app. */

export const plansOnSale = () => Plan.find({ is_active: true }).sort({ position: 1, price_pence: 1 }).lean();

export const openLocations = () => Location.find({ is_active: true }).sort({ _id: 1 }).lean();

export async function pageOf(slug: string) {
  return PAGE_SLUGS.includes(slug as PageSlug) ? Page.findById(slug).lean() : null;
}

async function settings<T extends string>(prefix: string, names: readonly T[]) {
  const found = await Setting.find({ _id: { $in: names.map((name) => prefix + name) } }).lean();
  return Object.fromEntries(names.map((name) => [name, found.find(({ _id }) => _id === prefix + name)?.value ?? null])) as Record<T, string | null>;
}

const CONTACT = ['email', 'phone', 'address'] as const;
const APP = ['ios', 'android'] as const;

export const contact = (): Promise<Contact> => settings('contact_', CONTACT);
/** Empty until the app is in the stores. */
export const appLinks = (): Promise<AppLinks> => settings('app_', APP);

export const saveSettings = (prefix: 'contact_' | 'app_', values: Record<string, string | null | undefined>) =>
  Promise.all(Object.entries(values).map(([name, value]) => Setting.updateOne({ _id: prefix + name }, { value: value ?? null }, { upsert: true })));
