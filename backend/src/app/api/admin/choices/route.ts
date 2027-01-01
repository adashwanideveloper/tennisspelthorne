import { admin } from '@/server/http';
import { Location, Sport } from '@/server/models';

/** The names for filters and forms. Everybody can load them, because a role may not include the list behind them. */
export const GET = admin('everybody', async () => {
  const names = async (list: typeof Sport) => (await list.find({ is_active: true }, 'name').sort({ name: 1 }).lean()).map(({ _id, name }) => ({ id: _id, name }));
  const [sports, locations] = await Promise.all([names(Sport), names(Location)]);
  return { data: { sports, locations } };
});
