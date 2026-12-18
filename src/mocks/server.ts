// MSW cho Node: chỉ dùng trong test.
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);
