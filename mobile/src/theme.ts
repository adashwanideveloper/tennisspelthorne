/** Colours for places that cannot use a class name, such as icons. The same values are in src/global.css. */
export const color = {
  brand: '#0069A8',
  brandTint: '#E5F1F9',
  navy: '#0A2F49',
  lime: '#A5E02A',
  ink: '#0E1A24',
  slate: '#5A6875',
  faint: '#8B98A4',
  line: '#DBE3E9',
  mist: '#F3F6F9',
  white: '#FFFFFF',
  red: '#D0342C',
};

/** Each child keeps one colour on their pass and photo, the same one the Admin Panel uses. */
const PASSES = [
  { fill: color.brand, text: color.white, soft: 'rgba(255,255,255,0.88)', line: 'rgba(255,255,255,0.22)', face: 'rgba(10,47,73,0.34)' },
  { fill: color.lime, text: color.ink, soft: 'rgba(14,26,36,0.72)', line: 'rgba(14,26,36,0.16)', face: 'rgba(14,26,36,0.16)' },
  { fill: color.navy, text: color.white, soft: 'rgba(255,255,255,0.78)', line: 'rgba(255,255,255,0.18)', face: 'rgba(255,255,255,0.18)' },
];
export const passFor = (id: number) => PASSES[id % 3];

/** Forms and texts stay readable on tablets. */
export const contentWidth = 560;
/** From this width, a tablet, pages put their parts side by side, in this much room. */
export const wideScreen = 700;
export const wideWidth = 1000;
/** Room that the floating tab bar needs at the end of a page. */
export const tabBarSpace = 86;
