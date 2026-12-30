import { router } from 'expo-router';
import { ChildForm } from '../../components/ChildForm';
import { useParent } from '../../lib/session';

export default function NewChild() {
  const { user, putPlayer } = useParent();
  return (
    <ChildForm
      lastName={user.last_name}
      onSaved={(player) => {
        putPlayer(player);
        router.replace(`/child/${player.id}`);
      }}
    />
  );
}
