import { CloudOff, Info, TriangleAlert, type LucideIcon } from '../icons';
import { Children, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View, type ScrollViewProps } from 'react-native';
import { useLayout } from '../lib/useLayout';
import { color, contentWidth, tabBarSpace, wideWidth } from '../theme';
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
  /** Uses the width of a tablet, for pages with `Columns` or `Grid`. */
  wide?: boolean;
};

/** A scrolling page that keeps the field being typed in above the keyboard. */
export function Screen({ title, intro, message, tab, top = tab, wide, children, ...props }: Props) {
  const { insets, edge } = useLayout();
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
        contentContainerStyle={{ flexGrow: 1, width: '100%', maxWidth: (wide ? wideWidth : contentWidth) + edge * 2, alignSelf: 'center', paddingTop: top ? insets.top + 12 : 4, paddingBottom: insets.bottom + (tab ? tabBarSpace : 24), paddingLeft: insets.left + edge, paddingRight: insets.right + edge }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        {...props}
      >
        {title && <Heading className={intro ? 'mb-1.5' : 'mb-5'}>{title}</Heading>}
        {typeof intro === 'string' ? <Body muted className="mb-6">{intro}</Body> : intro}
        {message && <FormMessage text={message} />}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Two parts of a page: side by side on tablets, one after the other on phones. `side` keeps the first one narrow. */
export function Columns({ side, children }: { side?: boolean; children: [ReactNode, ReactNode] }) {
  const { wide } = useLayout();
  return (
    <View className={wide ? 'flex-row items-start gap-8' : ''}>
      <View className={wide ? (side ? 'w-[300px]' : 'min-w-0 flex-1') : ''}>{children[0]}</View>
      <View className={wide ? 'min-w-0 flex-1' : ''}>{children[1]}</View>
    </View>
  );
}

/** Cards one below the other, in two columns on tablets. */
export function Grid({ children }: { children: ReactNode }) {
  const { wide } = useLayout();
  return (
    <View className={wide ? '-mx-1.5 flex-row flex-wrap' : ''}>
      {wide ? Children.toArray(children).map((card, index) => <View key={index} className="w-1/2 px-1.5">{card}</View>) : children}
    </View>
  );
}

/** What went wrong, or with `calm` something good to know. */
export function FormMessage({ text, calm }: { text: string; calm?: boolean }) {
  const Icon = calm ? Info : TriangleAlert;
  return (
    <View className={`mb-4 flex-row gap-3 rounded-2xl px-3.5 py-3 ${calm ? 'bg-brand-tint' : 'bg-[#FDEEED]'}`} accessibilityRole="alert">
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
      <IconTile icon={CloudOff} size={60} />
      <Heading className="mt-5 text-center text-[22px] leading-[28px]">This did not load</Heading>
      <Body muted className="mb-6 mt-1.5 max-w-[320px] text-center">{message}</Body>
      <Button title="Try again" onPress={retry} className="min-w-[180px]" />
      {children}
    </View>
  );
}

/** For a list that has nothing in it yet. */
export function Empty({ icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: ReactNode }) {
  return (
    <View className="items-center rounded-[20px] bg-mist px-5 py-7" style={{ borderCurve: 'continuous' }}>
      <IconTile icon={icon} size={48} tint="bg-white" />
      <Section className="mt-3 text-center">{title}</Section>
      <Body muted className={`mt-1 max-w-[320px] text-center ${children ? 'mb-5' : ''}`}>{text}</Body>
      {children}
    </View>
  );
}
