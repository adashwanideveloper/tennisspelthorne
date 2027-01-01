import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { contentWidth, wideScreen, wideWidth } from '../theme';

/** The room a page has. Small phones get a narrower edge, and on tablets two columns fit next to each other. */
export function useLayout() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const small = width < 360;
  const wide = width >= wideScreen;
  const edge = small ? 16 : wide ? 28 : 20;
  const room = Math.min(width - insets.left - insets.right - edge * 2, wide ? wideWidth : contentWidth);
  return { small, wide, edge, room, insets };
}
