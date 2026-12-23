import { http, HttpResponse } from 'msw';
import type { CreateExpenseInput, Expense, ExpenseStatus, MonthlyReport } from '../types/expense';
import { seedExpenses } from './seed';

const expensesPath = '*/api/expenses';
let expenses = seedExpenses.map((expense) => ({ ...expense }));
let nextId = seedExpenses.length + 1;

export function resetMockExpenses() {
  expenses = seedExpenses.map((expense) => ({ ...expense }));
  nextId = seedExpenses.length + 1;
}

function updateStatus(id: string, status: ExpenseStatus) {
  const expense = expenses.find((expense) => expense.id === id);
  if (!expense) {
    return HttpResponse.json({ message: '経費が見つかりませんでした。' }, { status: 404 });
  }

  expense.status = status;
  return HttpResponse.json(expense);
}

export const handlers = [
  http.get('*/api/reports/monthly', () => {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const report: MonthlyReport = {
      month: `${today.getFullYear()}-${month}`,
      budget: 150_000,
      spent: 107_075,
      byCategory: {
        travel: 34_892,
        entertainment: 26_720,
        supplies: 37_158,
        other: 8_305,
      },
    };

    return HttpResponse.json(report);
  }),

  http.get(expensesPath, ({ request }) => {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim().toLowerCase() ?? '';
    const status = searchParams.get('status');
    const results = expenses.filter((expense) => {
      const matchesQuery = expense.title.toLowerCase().includes(q)
        || expense.applicantName.toLowerCase().includes(q);
      return matchesQuery && (!status || expense.status === status);
    });
    return HttpResponse.json(results);
  }),

  http.post(expensesPath, async ({ request }) => {
    const input = (await request.json()) as CreateExpenseInput;
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const expense: Expense = {
      ...input,
      id: `exp-${String(nextId++).padStart(3, '0')}`,
      status: 'pending',
      appliedAt: `${today.getFullYear()}-${month}-${day}`,
    };
    expenses.unshift(expense);
    return HttpResponse.json(expense, { status: 201 });
  }),

  http.patch<{ id: string }>(`${expensesPath}/:id/approve`, ({ params }) =>
    updateStatus(params.id, 'approved')),
  http.patch<{ id: string }>(`${expensesPath}/:id/reject`, ({ params }) =>
    updateStatus(params.id, 'rejected')),
];
