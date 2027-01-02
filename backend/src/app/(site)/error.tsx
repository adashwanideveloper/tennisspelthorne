'use client';

import { Trouble } from '@/site/Trouble';

export default function Page({ error, retry }: { error: Error; retry: () => void }) {
  return <Trouble error={error} retry={retry} />;
}
