import { redirect } from 'next/navigation';
import { LoginForm } from '@/admin/LoginForm';
import { adminWhoIsHere } from '@/server/pages';

export default async function Page() {
  if (await adminWhoIsHere()) redirect('/admin');
  return <LoginForm />;
}
