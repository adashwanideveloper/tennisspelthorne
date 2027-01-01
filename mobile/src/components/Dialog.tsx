import { Dialog as HeroDialog } from 'heroui-native/dialog';
import { useState, type ReactNode } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { Button } from './Button';
import { FormMessage } from './Screen';
import { Body, Heading } from './Type';

/** A window over the page. Tapping next to it closes it. `footer` stays in sight while the rest scrolls. The library's animation puts it in the wrong place in browsers. */
export function Dialog({ open, onClose, title, footer, children }: { open: boolean; onClose: () => void; title: string; footer?: ReactNode; children: ReactNode }) {
  const { height } = useWindowDimensions();
  return (
    <HeroDialog isOpen={open} onOpenChange={(next) => !next && onClose()}>
      <HeroDialog.Portal>
        <HeroDialog.Overlay />
        <HeroDialog.Content isSwipeable={false} animation={Platform.OS === 'web' ? false : undefined} className="w-full max-w-[440px] self-center rounded-[24px] bg-white p-5">
          <Heading className="mb-1.5 text-[20px] leading-[26px] tracking-[-0.3px]">{title}</Heading>
          <ScrollView style={{ maxHeight: height * (footer ? 0.56 : 0.65) }} className="grow-0" showsVerticalScrollIndicator={false}>{children}</ScrollView>
          {footer && <View className="pt-3">{footer}</View>}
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
