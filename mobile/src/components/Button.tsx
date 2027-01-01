import type { LucideIcon } from '../icons';
import { Button as HeroButton } from 'heroui-native/button';
import { Spinner } from 'heroui-native/spinner';
import type { PressableProps } from 'react-native';
import { color } from '../theme';

const KINDS = {
  primary: { variant: 'primary', text: 'text-white', ink: color.white },
  soft: { variant: 'secondary', text: 'text-ink', ink: color.ink },
  lime: { variant: 'primary', text: 'text-ink', ink: color.ink },
  plain: { variant: 'ghost', text: 'text-brand', ink: color.brand },
  danger: { variant: 'ghost', text: 'text-danger', ink: color.red },
} as const;

type Props = { title: string; onPress: () => void; kind?: keyof typeof KINDS; busy?: boolean; disabled?: boolean; small?: boolean; icon?: LucideIcon; className?: string } & Pick<PressableProps, 'accessibilityLabel'>;

export function Button({ title, onPress, kind = 'primary', busy, disabled, small, icon: Icon, className = '', accessibilityLabel }: Props) {
  const look = KINDS[kind];
  return (
    <HeroButton
      variant={look.variant}
      size={small ? 'sm' : 'md'}
      onPress={onPress}
      isDisabled={busy || disabled}
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ busy: !!busy, disabled: !!(busy || disabled) }}
      className={`${small ? '' : 'h-[50px] px-5'} ${kind === 'lime' ? 'bg-lime' : ''} ${className}`}
    >
      {busy ? <Spinner size="sm" color={look.ink} /> : (
        <>
          {Icon && <Icon size={small ? 16 : 19} color={look.ink} strokeWidth={2.2} />}
          <HeroButton.Label maxFontSizeMultiplier={1.3} numberOfLines={1} className={`font-semibold ${small ? 'text-[15px]' : 'text-[16px]'} ${look.text}`}>{title}</HeroButton.Label>
        </>
      )}
    </HeroButton>
  );
}
