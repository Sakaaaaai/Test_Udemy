import type { CreateExpenseInput, Expense, ExpenseStatus, MonthlyReport } from '../types/expense';

const expensesUrl = '/api/expenses';

async function request<T>(url: string, message: string, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(url, init);
    if (!response.ok) throw new Error(message);
    return await response.json();
  } catch {
    throw new Error(message);
  }
}

export function fetchExpenses(params?: { q?: string; status?: ExpenseStatus }, signal?: AbortSignal) {
  const query = new URLSearchParams();
  if (params?.q) query.set('q', params.q);
  if (params?.status) query.set('status', params.status);

  const url = query.size > 0 ? `${expensesUrl}?${query}` : expensesUrl;
  return request<Expense[]>(url, '経費の一覧を取得できませんでした。', { signal });
}

export function fetchMonthlyReport(signal?: AbortSignal) {
  return request<MonthlyReport>('/api/reports/monthly', '月次経費レポートを取得できませんでした。', { signal });
}

export function createExpense(input: CreateExpenseInput) {
  return request<Expense>(expensesUrl, '経費を申請できませんでした。', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export function approveExpense(id: string) {
  return request<Expense>(`${expensesUrl}/${encodeURIComponent(id)}/approve`, '経費を承認できませんでした。', {
    method: 'PATCH',
  });
}

export function rejectExpense(id: string) {
  return request<Expense>(`${expensesUrl}/${encodeURIComponent(id)}/reject`, '経費を差し戻せませんでした。', {
    method: 'PATCH',
  });
}
