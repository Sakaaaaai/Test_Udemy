import { afterAll, afterEach, beforeAll } from 'vitest';
import '../index.css';
import { worker } from '../mocks/browser';
import { resetMockExpenses } from '../mocks/handlers';

beforeAll(() => worker.start({ quiet: true, onUnhandledFrame: 'bypass' }));

afterEach(() => {
  worker.resetHandlers();
  resetMockExpenses();
  localStorage.clear();
});

afterAll(() => worker.stop());
