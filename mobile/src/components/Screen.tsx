import { CloudOff, Info, TriangleAlert, type LucideIcon } from '../icons';
import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, contentWidth, tabBarSpace } from '../theme';
import { Button } from './Button';
import { IconTile } from './Icon';
import { Body, Heading, Section } from './Type';

type Props = Omit<ScrollViewProps, 'contentContainerStyle'> & {
  title?: string;
  intro?: ReactNode;
  message?: string | null;
  /** A page on one of the tabs: it starts under the clock and ends above the tab bar. */
  tab?: boolean;
  /** Without a header, the page has to leave room for the clock itself. */
  top?: boolean;
  width?: number;
};

/** A scrolling page that keeps the field being typed in above the keyboard. */
export function Screen({ title, intro, message, tab, top = tab, width = contentWidth, children, ...props }: Props) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  // The save button is at the bottom of a long form, the reason it failed is at the top.
  useEffect(() => {
    if (message) scroll.current?.scrollTo({ y: 0, animated: true });
  }, [message]);

  return (
    <KeyboardAvoidingView className="flex-1 bg-white" behavior={Platform.OS === 'android' ? 'padding' : undefined}>
      <ScrollView
        ref={scroll}
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1, width: '100%', maxWidth: width + 40, alignSelf: 'center', paddingTop: top ? insets.top + 16 : 8, paddingBottom: insets.bottom + (tab ? tabBarSpace : 28), paddingLeft: insets.left + 20, paddingRight: insets.right + 20 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        {...props}
      >
        {title && <Heading className={intro ? 'mb-2' : 'mb-6'}>{title}</Heading>}
        {typeof intro === 'string' ? <Body muted className="mb-7">{intro}</Body> : intro}
        {message && <FormMessage text={message} />}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** What went wrong, or with `calm` something good to know. */
export function FormMessage({ text, calm }: { text: string; calm?: boolean }) {
  const Icon = calm ? Info : TriangleAlert;
  return (
    <View className={`mb-5 flex-row gap-3 rounded-2xl px-4 py-3.5 ${calm ? 'bg-brand-tint' : 'bg-[#FDEEED]'}`} accessibilityRole="alert">
      <Icon size={20} color={calm ? color.brand : color.red} strokeWidth={2.2} />
      <Text className={`flex-1 text-[15px] leading-[20px] font-medium ${calm ? 'text-ink' : 'text-[#8F231D]'}`}>{text}</Text>
    </View>
  );
}

export function Loading() {
  return <View className="flex-1 items-center justify-center bg-white p-10"><ActivityIndicator size="large" color={color.brand} accessibilityLabel="Loading" /></View>;
}

export function Problem({ message, retry, children }: { message: string; retry: () => void; children?: ReactNode }) {
  return (
    <View className="flex-1 items-center justify-center bg-white p-8">
      <IconTile icon={CloudOff} size={72} />
      <Heading className="mt-6 text-center text-[24px] leading-[30px]">This did not load</Heading>
      <Body muted className="mb-7 mt-2 max-w-[320px] text-center">{message}</Body>
      <Button title="Try again" onPress={retry} className="min-w-[180px]" />
      {children}
    </View>
  );
}

/** For a list that has nothing in it yet. */
export function Empty({ icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: ReactNode }) {
  return (
    <View className="items-center rounded-[28px] bg-mist px-6 py-9" style={{ borderCurve: 'continuous' }}>
      <IconTile icon={icon} size={60} tint="bg-white" />
      <Section className="mt-4 text-center">{title}</Section>
      <Body muted className="mb-5 mt-1 text-center">{text}</Body>
      {children}
    </View>
  );
}
