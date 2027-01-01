import type { LucideIcon } from '../icons';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { color } from '../theme';

/** An icon on a small coloured tile, used at the start of rows and quick actions. */
export function IconTile({ icon: Icon, size = 38, tint = 'bg-brand-tint', ink = color.brand }: { icon: LucideIcon; size?: number; tint?: string; ink?: string }) {
  return (
    <View className={`items-center justify-center ${tint}`} style={{ width: size, height: size, borderRadius: size * 0.33, borderCurve: 'continuous' }}>
      <Icon size={size * 0.48} color={ink} strokeWidth={2} />
    </View>
  );
}

/** The club adds sports in the Admin Panel, so the picture is chosen by name with a tennis ball as the default. */
export function SportIcon({ name, size = 28, ink }: { name: string; size?: number; ink: string }) {
  const line = { stroke: ink, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/pickle/i.test(name) ? (
        <>
          <Rect x="4" y="2.500" width="11" height="13" rx="4.500" {...line} />
          <Path d="M9.500 15.500v5.500" {...line} />
          <Circle cx="18.500" cy="17.500" r="3" {...line} />
          <Path d="M8 7.500h.01M11 7.500h.01M8 10.800h.01M11 10.800h.01" {...line} />
        </>
      ) : /mini|tot/i.test(name) ? (
        <>
          <Circle cx="9" cy="9" r="6.300" {...line} />
          <Path d="M9 2.700v12.600M2.700 9h12.600M13.500 13.500 20.500 20.500" {...line} />
        </>
      ) : (
        <>
          <Circle cx="12" cy="12" r="9" {...line} />
          <Path d="M5.300 6.100c3.300 2.900 3.300 8.900 0 11.800M18.700 6.100c-3.300 2.900-3.300 8.900 0 11.800" {...line} />
        </>
      )}
    </Svg>
  );
}
