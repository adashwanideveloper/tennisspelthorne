/** Where the settings are. What each one means is written in .env.example. */
export const SETTINGS = 'backend/.env.local';

export const env = {
  get production() {
    return process.env.APP_ENV === 'production';
  },
  /** The address of this server, without a slash at the end. Used for the links in emails. */
  get url() {
    return (process.env.APP_URL || 'http://localhost:8000').replace(/\/+$/, '');
  },
  get secret() {
    const secret = process.env.APP_SECRET;
    if (!secret) throw new Error(`APP_SECRET is missing in ${SETTINGS}. Run: npm run setup`);
    return secret;
  },
  get database() {
    return { uri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017', name: process.env.MONGODB_DB || 'spelthorne' };
  },
};
