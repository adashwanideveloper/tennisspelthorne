import { textPage } from '@/server/pages';
import type { PageSlug } from '@/server/models';
import { Contents } from './Contents';
import { Head } from './parts';
import { Lines, partsOf } from './text';

const FULL_DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

/** A long text from the Admin Panel with a list of its headings. */
export async function LegalPage({ slug }: { slug: PageSlug }) {
  const { title, body, updated_at } = await textPage(slug);
  const parts = partsOf(body).map((part, index) => ({ ...part, id: `part-${index}` }));
  const titles = parts.flatMap(({ id, title }) => (title ? [{ id, title: title.replace(/^\d+[.)]\s*/, '') }] : []));

  return (
    <>
      <Head title={title} lead={`Last updated ${FULL_DATE.format(updated_at)}`} />
      <div className="wide space legal-page">
        {titles.length > 3 && <Contents titles={titles} />}
        <article className="text">
          {parts.map(({ id, title, lines }) => <section key={id} id={id}>{title && <h2>{title}</h2>}<Lines lines={lines} /></section>)}
        </article>
      </div>
    </>
  );
}
