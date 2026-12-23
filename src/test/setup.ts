import { afterAll, beforeAll } from 'vitest';
import '../index.css';
import { worker } from '../mocks/browser';

beforeAll(() => worker.start({ quiet: true, onUnhandledFrame: 'bypass' }));

afterAll(() => worker.stop());
