import { appendFile, mkdir } from 'node:fs/promises';
import nodemailer from 'nodemailer';
import { CLUB } from '@/brand';
import { env } from './env';

/** One part of an email. The HTML and the plain text are both made from it. */
export type Part = string | { code: string } | { steps: string[] } | { facts: [label: string, value: string][] } | { small: string } | { link: [label: string, url: string] };

type Mail = { to: string; subject: string; parts: Part[]; replyTo?: { name: string; address: string } };

export async function sendMail({ to, subject, parts, replyTo }: Mail) {
  const text = parts.map(asText).join('\n\n');

  if (process.env.MAIL_MAILER !== 'smtp') {
    const line = '-'.repeat(60);
    const entry = `\n${line}\nEmail to ${to}\n${subject}\n${line}\n${text}\n${line}\n`;
    console.log(entry);
    await mkdir('logs', { recursive: true }).then(() => appendFile('logs/mail.log', `${new Date().toISOString()}${entry}`)).catch(() => {});
    return;
  }

  const port = Number(process.env.MAIL_PORT || 587);
  const transport = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port,
    secure: port === 465,
    auth: process.env.MAIL_USERNAME ? { user: process.env.MAIL_USERNAME, pass: process.env.MAIL_PASSWORD } : undefined,
    connectionTimeout: 10_000,
  });
  await transport.sendMail({ from: { name: CLUB, address: process.env.MAIL_FROM_ADDRESS || process.env.MAIL_USERNAME || '' }, to, replyTo, subject, text, html: page(parts.map(asHtml).join('')) });
}

/** For emails that are only a confirmation: a problem with the mail server must not show the person an error. */
export const tryToSendMail = (mail: Mail) => sendMail(mail).catch((error) => console.error('This email was not sent:', mail.subject, error));

function asText(part: Part): string {
  if (typeof part === 'string') return part;
  if ('code' in part) return `Your code: ${part.code}`;
  if ('steps' in part) return part.steps.map((step, index) => `${index + 1}. ${step}`).join('\n');
  if ('facts' in part) return part.facts.map(([label, value]) => `${label}: ${value}`).join('\n');
  if ('link' in part) return `${part.link[0]}: ${part.link[1]}`;
  return part.small;
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '<br>');

function asHtml(part: Part): string {
  const p = (style: string, html: string) => `<p style="margin:0 0 16px${style}">${html}</p>`;
  if (typeof part === 'string') return p('', escape(part));
  if ('code' in part) return p(';font-size:36px;font-weight:700;letter-spacing:8px', part.code);
  if ('steps' in part) return `<ol style="margin:0 0 16px;padding-left:20px">${part.steps.map((step) => `<li>${escape(step)}</li>`).join('')}</ol>`;
  if ('link' in part) return p('', `<a href="${escape(part.link[1])}" style="color:#0069A8;font-weight:700">${escape(part.link[0])}</a>`);
  if ('small' in part) return p(';color:#52606D;font-size:14px', escape(part.small));

  const cell = 'padding:8px 0;border-top:1px solid #E1E7EC;vertical-align:top';
  const rows = part.facts.map(([label, value]) => `<tr><td style="${cell};padding-right:16px;color:#52606D;white-space:nowrap">${escape(label)}</td><td style="${cell};font-weight:600">${escape(value)}</td></tr>`);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:15px">${rows.join('')}</table>`;
}

const page = (body: string) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#F5F7F9;font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#0E1B2E">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:10px;overflow:hidden">
<tr><td style="background:#0069A8;color:#ffffff;padding:20px 28px;font-size:16px;font-weight:700">${escape(CLUB)}</td></tr>
<tr><td style="padding:28px 28px 12px;font-size:16px;line-height:1.55">${body}</td></tr>
</table>
</td></tr></table>
</body>
</html>`;

/** Where the app can be downloaded, for the links in emails. */
export const appLink = () => `${env.url}/#app`;
