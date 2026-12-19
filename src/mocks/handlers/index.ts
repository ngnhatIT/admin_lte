import { auditHandlers } from './audit';
import { authHandlers } from './auth';
import { overviewHandlers } from './overview';
import { productsHandlers } from './products';
import { rolesHandlers } from './roles';
import { usersHandlers } from './users';

export const handlers = [
  ...authHandlers,
  ...usersHandlers,
  ...productsHandlers,
  ...overviewHandlers,
  ...rolesHandlers,
  ...auditHandlers,
];
