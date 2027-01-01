import { appLinks, contact } from '@/server/club';
import { admin } from '@/server/http';
import { Page, PAGE_SLUGS } from '@/server/models';

export const GET = admin('content', async () => {
  const pages = await Page.find().lean();
  return {
    data: {
      pages: PAGE_SLUGS.flatMap((slug) => pages.filter((page) => page._id === slug)).map(({ _id, title, body, updated_at }) => ({ slug: _id, title, body, updated_at })),
      contact: await contact(),
      app: await appLinks(),
    },
  };
});
