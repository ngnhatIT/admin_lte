import type {} from '@testing-library/jest-dom/vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

// Import '@testing-library/jest-dom/vitest' không gắn được matcher (nạp bản vitest khác) nên extend trực tiếp.
expect.extend(matchers);
afterEach(cleanup);
