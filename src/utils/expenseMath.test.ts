import { describe, expect, it } from 'vitest';
import type { Expense } from '../types/expense';
import { calcTax, calcTotal, formatYen, sumTotals } from './expenseMath';

describe('calcTax：消費税は1円未満を切り捨てる', () => {
  it.each([
    { amount: 1, rate: 0.1, tax: 0 },
    { amount: 9, rate: 0.1, tax: 0 },
    { amount: 10, rate: 0.1, tax: 1 },
    { amount: 19, rate: 0.1, tax: 1 },
    { amount: 12, rate: 0.08, tax: 0 },
    { amount: 13, rate: 0.08, tax: 1 },
    { amount: 25, rate: 0.08, tax: 2 },
    { amount: 1_000_000, rate: 0.08, tax: 80_000 },
    { amount: 1_000_000, rate: 0.1, tax: 100_000 },
  ])('$amount円・税率$rate → $tax円', ({ amount, rate, tax }) => {
    expect(calcTax(amount, rate)).toBe(tax);
  });

  it('割り切れる金額では、小数の誤差で1円ずれない', () => {
    for (let base = 1; base <= 10_000; base += 1) {
      expect(calcTax(base * 100, 0.08)).toBe(base * 8);
      expect(calcTax(base * 100, 0.1)).toBe(base * 10);
    }
  });
});

describe('calcTotal', () => {
  it.each([
    { amount: 27_000, rate: 0.1, total: 29_700 },
    { amount: 6_250, rate: 0.08, total: 6_750 },
    { amount: 1, rate: 0.1, total: 1 },
  ])('$amount円・税率$rate → 税込$total円', ({ amount, rate, total }) => {
    expect(calcTotal(amount, rate)).toBe(total);
  });
});

describe('sumTotals', () => {
  const expense = (amountExclTax: number, taxRate: Expense['taxRate']): Expense => ({
    id: 'exp-001', title: '電車代', applicantName: '田中', category: 'travel',
    amountExclTax, taxRate, status: 'pending', appliedAt: '2026-12-01',
  });

  it('0件なら0円', () => {
    expect(sumTotals([])).toBe(0);
  });

  it('税率が混ざっていても、1件ずつ端数を切り捨ててから合計する', () => {
    expect(sumTotals([expense(19, 0.1), expense(19, 0.1), expense(13, 0.08)])).toBe(54);
  });
});

describe('formatYen', () => {
  it.each([
    [0, '¥0'],
    [999, '¥999'],
    [1_000, '¥1,000'],
    [1_234_567, '¥1,234,567'],
  ])('%i → %s', (amount, text) => {
    expect(formatYen(amount)).toBe(text);
  });
});
