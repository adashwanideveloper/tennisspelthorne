import { app } from '@/server/http';
import { changePassword } from '@/server/login';

export const PUT = app(['parent'], ({ account, body }) => changePassword(account, body), { limit: 'login' });
