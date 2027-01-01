import { admin } from '@/server/http';
import { changePassword } from '@/server/login';

export const PUT = admin('everybody', ({ account, body }) => changePassword(account, body), { limit: 'login' });
