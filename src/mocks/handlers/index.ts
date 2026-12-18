import { authHandlers } from './auth';
import { overviewHandlers } from './overview';
import { productsHandlers } from './products';
import { usersHandlers } from './users';

export const handlers = [
  ...authHandlers,
  ...usersHandlers,
  ...productsHandlers,
  ...overviewHandlers,
];
