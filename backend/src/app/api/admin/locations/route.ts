import { addToList, showList } from '@/server/lists';

export const GET = showList('locations');
export const POST = addToList('locations');
