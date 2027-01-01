/** Every address under /api that does not exist. */
const missing = () => Response.json({ code: 'not_found', message: 'Not found.' }, { status: 404 });

export { missing as DELETE, missing as GET, missing as PATCH, missing as POST, missing as PUT };
