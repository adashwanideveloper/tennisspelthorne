import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { AccessProvider } from '@/admin/access';
import { SMALL_MENU } from '@/admin/menu';
import { Shell } from '@/admin/Shell';
import { ToastProvider } from '@/admin/ui';
import { meOf } from '@/server/auth';
import { adminWhoIsHere } from '@/server/pages';

/** Around every page of the Admin Panel: checks the login, and shows the menu that fits the role. */
export default async function Layout({ children }: LayoutProps<'/admin'>) {
  const account = await adminWhoIsHere();
  if (!account) redirect('/admin/login');
  const small = (await cookies()).get(SMALL_MENU)?.value === '1';
  const phone = /mobile/i.test((await headers()).get('user-agent') ?? '');

  return (
    <ToastProvider>
      <AccessProvider me={meOf(account)}>
        <Shell small={small} phone={phone}>{children}</Shell>
      </AccessProvider>
    </ToastProvider>
  );
}
