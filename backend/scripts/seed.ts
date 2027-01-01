import { fill, run } from './tools';

/** Fills in what is missing. Nothing that is already in the database is changed or deleted. */
await run(fill);
