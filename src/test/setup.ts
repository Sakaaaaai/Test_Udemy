import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import '../index.css';
import './disable-animations.css';
import { worker } from '../mocks/browser';
import { resetMockExpenses } from '../mocks/handlers';

beforeAll(() => worker.start({ quiet: true, onUnhandledFrame: 'bypass' }));

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  resetMockExpenses();
  worker.resetHandlers();
});

afterAll(() => worker.stop());
