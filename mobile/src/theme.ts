/** Brand colours and fonts. Change them here to rebrand the whole app. All colours are flat. */
export const color = {
  court: '#1668E3',
  courtDeep: '#0F55C2',
  courtTint: '#E6F0FF',
  sky: '#4C93F5',
  ball: '#DDF044',
  ballDeep: '#CADD2C',
  clay: '#C94F26',
  grass: '#23823F',
  ink: '#0E1B2E',
  slate: '#56647A',
  line: '#DEE4EC',
  fieldLine: '#8A97AA',
  bg: '#F3F6FA',
  white: '#FFFFFF',
  red: '#D92D20',
};

export const font = { heading: 'ArchivoWide-Bold', label: 'ArchivoWide-SemiBold' };

const SURFACES = [color.court, color.clay, color.grass];

/** Each child keeps one court surface colour, the same one the Admin Panel uses. */
export const surface = (id: number) => SURFACES[id % 3];

/** Keeps lines readable on tablets. */
export const contentWidth = 560;
