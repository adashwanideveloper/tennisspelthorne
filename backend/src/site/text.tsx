import { Fragment } from 'react';
import { wholePostcode } from '@/shared/format';

/*
 * Shows the plain text that is typed in the Admin Panel. The app follows the same rules (mobile/src/components/PageBody.tsx):
 * an empty line starts a new paragraph, a short first line above more text is its heading, and lines that start with "- " are a list.
 */

export type TextPart = { title: string | null; lines: string[] };

/** The text cut at its headings. Only the first part can be without one. */
export function partsOf(text: string) {
  const parts: TextPart[] = [];
  for (const block of wholePostcode(text.trim()).split(/\r?\n\s*\r?\n/)) {
    const lines = block.split(/\r?\n/);
    const hasTitle = lines.length > 1 && lines[0].length <= 80 && !/^- |[.,:;]$/.test(lines[0]);
    if (hasTitle) parts.push({ title: lines[0], lines: lines.slice(1) });
    else if (parts.length === 0) parts.push({ title: null, lines });
    else parts[parts.length - 1].lines.push(...lines);
  }
  return parts;
}

export function Lines({ lines }: { lines: string[] }) {
  const groups: (string | string[])[] = [];
  for (const line of lines) {
    const last = groups.at(-1);
    if (!line.startsWith('- ')) groups.push(line);
    else if (Array.isArray(last)) last.push(line.slice(2));
    else groups.push([line.slice(2)]);
  }
  return groups.map((group, index) =>
    typeof group === 'string' ? <p key={index}><Line text={group} /></p> : <ul key={index}>{group.map((item, number) => <li key={number}><Line text={item} /></li>)}</ul>,
  );
}

/** Email addresses become links. */
function Line({ text }: { text: string }) {
  return text.split(/([\w.+-]+@[\w-]+(?:\.[\w-]+)+)/).map((piece, index) => (index % 2 ? <a key={index} href={`mailto:${piece}`}>{piece}</a> : piece));
}

/** A whole text below each other. */
export const Text = ({ body }: { body: string }) => partsOf(body).map(({ title, lines }, index) => <Fragment key={index}>{title && <h2>{title}</h2>}<Lines lines={lines} /></Fragment>);

/** The first part as an introduction, and each part with a heading as a block of its own. */
export function splitText(body: string) {
  const parts = partsOf(body);
  return { intro: parts[0].title === null ? parts[0].lines : [], blocks: parts.filter(({ title }) => title !== null) };
}

export const Blocks = ({ parts }: { parts: TextPart[] }) => <div className="parts">{parts.map(({ title, lines }) => <section key={title}><h2>{title}</h2><Lines lines={lines} /></section>)}</div>;
