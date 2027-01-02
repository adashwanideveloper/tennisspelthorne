'use client';

import { Problem } from '@/admin/ui';

/** For example when the database does not answer. While developing, the message says what to do. */
export default function Page({ error, retry }: { error: Error; retry: () => void }) {
  return <main id="page"><Problem message={error.message} retry={retry} /></main>;
}
