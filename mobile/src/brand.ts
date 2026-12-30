import names from '../brand.json';

/**
 * The club's names and logo. Do not edit brand.json or the pictures here: change them in
 * backend/resources/brand and run "composer brand", then the website and Admin Panel match too.
 */
export const brand = {
  name: names.name,
  shortName: names.short_name,
  logo: require('../assets/logo.png'),
  /** Width divided by height of the logo picture. */
  logoShape: names.logo_shape,
};
