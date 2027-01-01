import { app } from '@/server/http';
import { changePassword } from '@/server/login';

export const PUT = app(['coach'], ({ account, body }) => changePassword(account, body), { limit: 'login' });
