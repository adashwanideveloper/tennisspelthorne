import { router } from 'expo-router';
import { FileText, Info, LogOut, MessageCircle, ReceiptText, ShieldCheck } from '../icons';
import { brand } from '../brand';
import { useSession } from '../lib/session';
import { Button } from './Button';
import { Group, LinkRow } from './Rows';

/** The last part of the Account screen, the same for parents and children. */
export function ClubLinks() {
  const { logOut } = useSession();
  return (
    <>
      <Group title={brand.shortName}>
        <LinkRow icon={Info} title="About us" onPress={() => router.push('/page/about')} />
        <LinkRow icon={MessageCircle} title="Contact us" onPress={() => router.push('/page/contact')} />
        <LinkRow icon={FileText} title="Terms and conditions" onPress={() => router.push('/page/terms')} />
        <LinkRow icon={ReceiptText} title="Refunds and cancellation" onPress={() => router.push('/page/refunds')} />
        <LinkRow icon={ShieldCheck} title="Privacy policy" onPress={() => router.push('/page/privacy')} />
      </Group>
      <Button title="Log out" kind="danger" icon={LogOut} onPress={logOut} />
    </>
  );
}
