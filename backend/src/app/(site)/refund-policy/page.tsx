import type { Metadata } from 'next';
import { textPage } from '@/server/pages';
import { LegalPage } from '@/site/LegalPage';

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await textPage('refunds')).title });

export default function Page() {
  return <LegalPage slug="refunds" />;
}
