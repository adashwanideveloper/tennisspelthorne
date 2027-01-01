/** An error the apps can act on: `code` stays the same, `message` is shown to the person. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 409,
  ) {
    super(message);
  }
}

/** Something in a form is not right. Each field has the text that is shown under it. */
export class Refused extends Error {
  constructor(readonly fields: Record<string, string>) {
    super(Object.values(fields)[0]);
  }
}

export const notFound = () => new ApiError('not_found', 'This is no longer available.', 404);
