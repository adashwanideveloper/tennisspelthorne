import { StyleSheet } from 'react-native';

/** Colours and sizes. Change them here to restyle the whole app. All colours are flat. */
export const color = {
  brand: '#0069A8',
  brandDeep: '#00507F',
  brandTint: '#E8F2F8',
  lime: '#92D60A',
  greenTint: '#E8F4EA',
  clay: '#B8501F',
  clayTint: '#FBEEE7',
  ink: '#15212B',
  slate: '#5B6875',
  faint: '#8794A1',
  line: '#E3E8ED',
  fieldLine: '#C6CFD8',
  bg: '#F5F7F9',
  white: '#FFFFFF',
  red: '#C62F26',
  redTint: '#FCEDEC',
};

const TINTS = [
  { fill: color.brandTint, text: color.brandDeep },
  { fill: color.clayTint, text: color.clay },
  { fill: color.greenTint, text: '#246B2F' },
];

/** Each child keeps one colour, the same one the Admin Panel uses. */
export const tintFor = (id: number) => TINTS[id % 3];

export const radius = 12;
export const hairline = StyleSheet.hairlineWidth;

/** Forms and texts stay readable on tablets. */
export const contentWidth = 520;
/** From this width the home screen uses two columns. */
export const wideScreen = 760;
