'use client';

import { Problem } from '@/admin/ui';

/** For example when the database does not answer. While developing, the message says what to do. On the live server it stands in the log. */
export default function Page({ error, retry }: { error: Error; retry: () => void }) {
  const message = process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong on the server. Please try again in a few minutes.';
  return <main id="page"><Problem message={message} retry={retry} /></main>;
}
