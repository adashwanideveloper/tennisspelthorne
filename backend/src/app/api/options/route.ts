import { open } from '@/server/http';
import { Location, Sport } from '@/server/models';

/** The choices in the form of a child. */
export const GET = open(async () => {
  const [sports, locations] = await Promise.all([Sport.find({ is_active: true }).sort({ name: 1 }).lean(), Location.find({ is_active: true }).sort({ name: 1 }).lean()]);
  return {
    data: {
      sports: sports.map(({ _id, name }) => ({ id: _id, name })),
      locations: locations.map(({ _id, name, address }) => ({ id: _id, name, address: address ?? null })),
    },
  };
});
