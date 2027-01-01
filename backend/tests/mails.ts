/** The emails of the running test. They are collected here instead of being sent. */
export const mails: { to: string; subject: string; text: string; html: string; replyTo?: { name: string; address: string } }[] = [];

export const lastCode = (email: string) => /\d{6}/.exec(mails.findLast(({ to }) => to === email)?.subject ?? '')?.[0] ?? '';
