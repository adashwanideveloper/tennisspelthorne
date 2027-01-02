'use server';

import { headers } from 'next/headers';
import { after } from 'next/server';
import { connect } from '@/server/db';
import { ApiError, Refused } from '@/server/errors';
import { addressOf, tidy } from '@/server/http';
import { limitTries } from '@/server/limits';
import { Plan } from '@/server/models';
import { chooseMembership, requestSession, tellAboutMembership, tellAboutSession } from '@/server/website';
import type { Answer } from './Form';

/* What happens when a form of the website is sent. */

export async function askForSession(_before: Answer, form: FormData) {
  return receive(form, async (values) => {
    const request = await requestSession({ ...values, days: form.getAll('days') });
    after(() => tellAboutSession(request));
  });
}

export async function signUp(_before: Answer, form: FormData) {
  return receive(form, async ({ plan: slug, ...values }) => {
    const plan = await Plan.findOne({ slug: String(slug), is_active: true }).lean();
    if (!plan) throw new ApiError('not_on_sale', 'This plan is no longer on sale. Please choose another one.');
    const order = await chooseMembership(plan, values);
    after(() => tellAboutMembership(order));
  });
}

/** Saves the answers, or says what is wrong with them. */
async function receive(form: FormData, save: (values: Record<string, unknown>) => Promise<void>): Promise<Answer> {
  const names = [...new Set(form.keys())].filter((name) => !name.startsWith('$'));
  const values = Object.fromEntries(names.map((name) => {
    const all = form.getAll(name).filter((value) => typeof value === 'string');
    return [name, all.length > 1 ? all : (all[0] ?? '')];
  }));
  if (values.website) return { sent: true };

  try {
    await connect();
    await limitTries('forms', addressOf({ headers: await headers() }));
    await save(tidy(values));
    return { sent: true };
  } catch (error) {
    if (error instanceof Refused) return { values, errors: error.fields, message: 'Please check the marked fields below.' };
    if (error instanceof ApiError) return { values, message: error.message };
    console.error(error);
    return { values, message: 'Your answers did not arrive. Please try again in a few minutes, or call us.' };
  }
}
