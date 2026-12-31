/** Links that open the app from the browser: after a payment, and after the login with Google. */
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  // The app was only waiting behind the browser, so the person stays on the screen that knows what to do.
  if (!initial && /(^|\/)(payments|login)\b/.test(path)) return null;
  return path;
}
