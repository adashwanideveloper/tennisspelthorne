import type { Metadata } from 'next';
import Link from 'next/link';
import { textPage } from '@/server/pages';
import { FREE_SESSION } from '@/site/facts';
import { Head } from '@/site/parts';
import { Blocks, Lines, splitText } from '@/site/text';

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await textPage('about')).title });

export default async function Page() {
  const { title, body } = await textPage('about');
  const { intro, blocks } = splitText(body);

  return (
    <>
      <Head title={title} />
      <div className="wide space">
        <div className="split">
          <div className="text intro"><Lines lines={intro} /></div>
          <img src="/site/img/coaching.jpg" alt="A girl lying on court behind a row of tennis balls" width="1900" height="1308" />
        </div>
        <Blocks parts={blocks} />
        <p className="buttons"><Link className="button" href={FREE_SESSION}>Book a free session</Link><Link className="button line" href="/contact">Contact us</Link></p>
      </div>
    </>
  );
}
