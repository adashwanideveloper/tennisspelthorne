'use client';

/** While developing, the message says what is wrong, for example that MongoDB is not running. Visitors never see it. */
export const Trouble = ({ error, retry }: { error: Error; retry: () => void }) => (
  <div className="result-page">
    <section className="result">
      <h1>Something went wrong</h1>
      <p>This is our fault, not yours. Please try again in a few minutes.</p>
      {process.env.NODE_ENV === 'development' && <p className="notice bad">{error.message}</p>}
      <p><button className="button" type="button" onClick={() => retry()}>Try again</button></p>
    </section>
  </div>
);
