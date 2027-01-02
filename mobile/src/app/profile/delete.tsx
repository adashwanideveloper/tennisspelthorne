import { View } from 'react-native';
import { useState } from 'react';
import { CircleX, LockKeyhole, ReceiptText, type LucideIcon } from '../../icons';
import { Button } from '../../components/Button';
import { Confirm } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { Screen } from '../../components/Screen';
import { useToast } from '../../components/Toast';
import { Body } from '../../components/Type';
import { api, type ApiError } from '../../lib/api';
import { useParent } from '../../lib/session';
import { useFeatures } from '../../lib/useFeatures';
import { useForm } from '../../lib/useForm';
import { filled } from '../../lib/validate';
import { color } from '../../theme';


/** Apple and Google ask for this in every app where people can make an account. */
export default function DeleteAccount() {
  const { user, endSession } = useParent();
  const { bookings, memberships } = useFeatures();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const form = useForm({ password: '' }, { ...(user.has_password && { password: filled('Please fill in your password.') }) });

  const gone = [
    "Your profile, your children's profiles and photos",
    bookings ? 'Bookings, trial results and messages' : 'The forms you sent on our website',
    ...(memberships ? ['Memberships. They end today, and cards are no longer charged'] : []),
  ];
  const lines: [LucideIcon, string, string][] = [
    ...gone.map((text): [LucideIcon, string, string] => [CircleX, color.red, text]),
    [ReceiptText, color.brand, 'The records of your payments stay, because tax law asks for them'],
  ];

  const remove = async () => {
    try {
      await api('POST', '/profile/delete', user.has_password ? form.values : undefined);
    } catch (error) {
      // The window closes, so the message next to the password can be read.
      if ((error as ApiError).fields.password) {
        setAsking(false);
        form.setErrors((error as ApiError).fields);
        return;
      }
      throw error;
    }
    endSession();
    toast('Your account is deleted');
  };

  return (
    <Screen title="Delete account" intro="This deletes your family's account for good. It cannot be undone." message={form.message}>
      <View className="mb-5 gap-3 rounded-[20px] bg-mist p-4" style={{ borderCurve: 'continuous' }}>
        {lines.map(([Icon, tint, text]) => (
          <View key={text} className="flex-row gap-3">
            <Icon size={22} color={tint} strokeWidth={2.1} />
            <Body className="flex-1 text-[15px] leading-[21px]">{text}</Body>
          </View>
        ))}
      </View>
      {user.has_password && <Field label="Your password" icon={LockKeyhole} password placeholder="To be sure it is you" {...form.field('password')} autoComplete="current-password" textContentType="password" />}
      <Button title="Delete account" onPress={() => form.check() && setAsking(true)} className="bg-danger" />
      <Confirm
        open={asking}
        onClose={() => setAsking(false)}
        title="Delete for good?"
        text="Your family's account is deleted now. The club cannot bring it back."
        action="Yes, delete it"
        danger
        onConfirm={remove}
      />
    </Screen>
  );
}
