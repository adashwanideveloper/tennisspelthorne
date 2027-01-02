'use client';

import { CLUB } from '@/brand';
import { Trouble } from '@/site/Trouble';
import './(site)/site.css';

/** Shown instead of the whole website when even its frame cannot be made, for example without a database. */
export default function Page({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <html lang="en-GB">
      <body>
        <title>Something went wrong</title>
        <header className="top"><div className="wide"><a className="home" href="/"><img className="logo" src="/brand/logo.png" alt={CLUB} height="64" /></a></div></header>
        <main id="main"><Trouble error={error} retry={retry} /></main>
      </body>
    </html>
  );
}
