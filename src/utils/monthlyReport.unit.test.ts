import { expect, it } from 'vitest';
import { getBudgetStatus, getDeadlineStatus } from './monthlyReport';

it.each([
  ['24日', new Date(2026, 11, 24), 'upcoming', 1],
  ['25日', new Date(2026, 11, 25), 'today', 0],
  ['26日', new Date(2026, 11, 26), 'past', 1],
  ['月初の1日', new Date(2026, 11, 1), 'upcoming', 24],
  ['31日の月末', new Date(2026, 11, 31), 'past', 6],
  ['うるう年の2月29日', new Date(2024, 1, 29), 'past', 4],
  ['24日の23:59', new Date(2026, 11, 24, 23, 59), 'upcoming', 1],
  ['25日の23:59', new Date(2026, 11, 25, 23, 59), 'today', 0],
])('%sの締め日判定と日数が分かる', (_label, now, status, days) => {
  expect(getDeadlineStatus(now)).toEqual({ status, days });
});

it.each([
  ['79.9%', 799, 1_000, 79.9, 'normal'],
  ['80%', 800, 1_000, 80, 'warning'],
  ['100%', 1_000, 1_000, 100, 'warning'],
  ['100%超', 1_001, 1_000, 100.1, 'over'],
  ['予算も支出も0円', 0, 0, 0, 'normal'],
  ['予算0円で支出あり', 1, 0, Infinity, 'over'],
  ['負の予算で支出0円', 0, -1, 0, 'normal'],
  ['負の予算で支出あり', 1, -1, Infinity, 'over'],
])('%sの予算達成率と利用状況が分かる', (_label, spent, budget, percent, status) => {
  expect(getBudgetStatus(spent, budget)).toEqual({ percent, status });
});
