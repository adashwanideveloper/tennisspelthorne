import { router } from 'expo-router';
import { brand } from '../brand';
import { useSession } from '../lib/session';
import { Button } from './Button';
import { Group, LinkRow } from './Rows';

/** The last part of the Account screen, the same for parents and children. */
export function ClubLinks() {
  const { logOut } = useSession();
  return (
    <>
      <Group title={brand.name}>
        <LinkRow title="About us" onPress={() => router.push('/page/about')} />
        <LinkRow title="Contact us" onPress={() => router.push('/page/contact')} />
        <LinkRow title="Terms and conditions" onPress={() => router.push('/page/terms')} />
        <LinkRow title="Refunds and cancellation" onPress={() => router.push('/page/refunds')} />
        <LinkRow title="Privacy policy" onPress={() => router.push('/page/privacy')} />
      </Group>
      <Button title="Log out" kind="danger" onPress={logOut} />
    </>
  );
}
