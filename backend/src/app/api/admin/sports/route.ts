import { addToList, showList } from '@/server/lists';

export const GET = showList('sports');
export const POST = addToList('sports');
