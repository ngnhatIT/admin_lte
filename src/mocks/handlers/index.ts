import { accountHandlers } from './account';
import { reportsHandlers } from './reports';
import { purchaseOrdersHandlers } from './purchaseOrders';
import { auditHandlers } from './audit';
import { notificationsHandlers } from './notifications';
import { searchHandlers } from './search';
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
  ...notificationsHandlers,
  ...searchHandlers,
  ...accountHandlers,
  ...reportsHandlers,
  ...purchaseOrdersHandlers,
];
