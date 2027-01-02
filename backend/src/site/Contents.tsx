'use client';

/** The headings of a long page. On phones and tablets the list starts closed, so the text begins on the first screen. */
export const Contents = ({ titles }: { titles: { id: string; title: string }[] }) => (
  <nav className="contents" aria-labelledby="contents">
    <details open ref={(list) => { if (list && matchMedia('(max-width: 999px)').matches) list.open = false; }}>
      <summary id="contents">On this page</summary>
      <ol>{titles.map(({ id, title }) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}</ol>
    </details>
  </nav>
);
