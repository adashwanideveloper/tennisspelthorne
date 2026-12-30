import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const LINES = {
  back: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  check: 'm5 12.5 4.500 4.500L19 7.500',
  plus: 'M12 5v14M5 12h14',
};

export function Icon({ name, size = 22, color }: { name: keyof typeof LINES; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d={LINES[name]} />
    </Svg>
  );
}

const TABS = {
  home: <Path d="M3 10.500 12 3l9 7.500V21h-6v-6H9v6H3z" />,
  membership: (
    <>
      <Rect x="2.500" y="5" width="19" height="14" rx="2.500" />
      <Path d="M6 15h5" strokeLinecap="round" />
      <Path d="M2.500 9.500h19" />
    </>
  ),
  account: (
    <>
      <Circle cx="12" cy="8" r="4.200" />
      <Path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7z" />
    </>
  ),
};

export function TabIcon({ name, color, focused }: { name: keyof typeof TABS; color: ColorValue; focused: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={focused ? 2.200 : 1.700} strokeLinejoin="round">
      {TABS[name]}
    </Svg>
  );
}
