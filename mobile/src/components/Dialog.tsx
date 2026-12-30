import { Dialog as HeroDialog } from 'heroui-native/dialog';
import { useState, type ReactNode } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { Button } from './Button';
import { FormMessage } from './Screen';
import { Body, Heading } from './Type';

/** A window over the page. Tapping next to it closes it. The library's animation puts it in the wrong place in browsers. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { height } = useWindowDimensions();
  return (
    <HeroDialog isOpen={open} onOpenChange={(next) => !next && onClose()}>
      <HeroDialog.Portal>
        <HeroDialog.Overlay />
        <HeroDialog.Content isSwipeable={false} animation={Platform.OS === 'web' ? false : undefined} className="w-full max-w-[440px] self-center rounded-[28px] bg-white p-6">
          <Heading className="mb-2 text-[22px] leading-[28px]">{title}</Heading>
          <ScrollView style={{ maxHeight: height * 0.65 }} className="grow-0" showsVerticalScrollIndicator={false}>{children}</ScrollView>
        </HeroDialog.Content>
      </HeroDialog.Portal>
    </HeroDialog>
  );
}

/** Asks before something that cannot be undone. */
export function Confirm({ open, onClose, title, text, action, danger, onConfirm }: { open: boolean; onClose: () => void; title: string; text: string; action: string; danger?: boolean; onConfirm: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setError(null);
    onClose();
  };
  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={close} title={title}>
      <Body muted className="mb-5">{text}</Body>
      {error && <FormMessage text={error} />}
      <View className="gap-2">
        <Button title={action} onPress={confirm} busy={busy} className={danger ? 'bg-danger' : ''} />
        <Button title="Go back" kind="soft" onPress={close} disabled={busy} />
      </View>
    </Dialog>
  );
}
