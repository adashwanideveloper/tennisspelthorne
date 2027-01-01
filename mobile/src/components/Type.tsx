import { Text, type TextProps } from 'react-native';

/** The typeface is Figtree; sizes follow the phone's text size setting up to a limit that still fits. */
export function Heading({ className = '', ...props }: TextProps) {
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} {...props} className={`text-[26px] leading-[32px] font-bold tracking-[-0.5px] text-ink ${className}`} />;
}

/** The title above a group on a page. */
export function Section({ className = '', ...props }: TextProps) {
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} {...props} className={`text-[17px] leading-[23px] font-bold tracking-[-0.2px] text-ink ${className}`} />;
}

export function Body({ className = '', muted, ...props }: TextProps & { muted?: boolean }) {
  return <Text {...props} className={`text-[16px] leading-[23px] font-normal ${muted ? 'text-slate' : 'text-ink'} ${className}`} />;
}

export function Small({ className = '', ...props }: TextProps) {
  return <Text {...props} className={`text-[14px] leading-[19px] font-normal text-slate ${className}`} />;
}
