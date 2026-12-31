let sent: string | null = null;

/** This phone's address for notifications. Logging out takes it off the account. */
export const pushToken = () => sent;
export const setPushToken = (token: string) => {
  sent = token;
};
