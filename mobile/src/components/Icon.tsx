import type { ColorValue } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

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
  children: (
    <>
      <Circle cx="8.500" cy="8" r="3.700" />
      <Path d="M1.500 20.500c0-4 3-6.500 7-6.500s7 2.500 7 6.500z" />
      <Circle cx="17.500" cy="9.500" r="2.800" />
      <Path d="M17.500 14.200c3 0 5 2 5 5.300h-5" />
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
    <Svg width={26} height={26} viewBox="0 0 24 24" fill={focused ? color : 'none'} stroke={color} strokeWidth={1.7} strokeLinejoin="round">
      {TABS[name]}
    </Svg>
  );
}

export function Ball({ size, seam = '#0E1B2E' }: { size: number; seam?: string }) {
  return (
    <Svg width={size} height={size} viewBox="-20 -20 40 40">
      <Circle r="19" fill="#DDF044" />
      <G fill="none" stroke={seam} strokeWidth={2.2}>
        <Path d="M-11.800-14.800C-.400-5.700-.400 5.700-11.800 14.800M11.800-14.800C.400-5.700.400 5.700 11.800 14.800" />
      </G>
    </Svg>
  );
}
