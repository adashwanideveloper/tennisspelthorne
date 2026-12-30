const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

// Uniwind turns the Tailwind class names in src/ into React Native styles.
module.exports = withUniwindConfig(getDefaultConfig(__dirname), { cssEntryFile: './src/global.css', dtsFile: './src/uniwind-types.d.ts' });
