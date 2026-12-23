import type { Expense } from '../types/expense';

export function calcTax(amountExclTax: number, taxRate: number) {
  return Math.floor((amountExclTax * Math.round(taxRate * 100)) / 100);
}

export function calcTotal(amountExclTax: number, taxRate: number) {
  return amountExclTax + calcTax(amountExclTax, taxRate);
}

export function sumTotals(expenses: Expense[]) {
  return expenses.reduce((sum, expense) => sum + calcTotal(expense.amountExclTax, expense.taxRate), 0);
}

export function formatYen(n: number) {
  return `¥${n.toLocaleString('ja-JP')}`;
}

type ExpenseForm = {
  title: string;
  applicantName: string;
  amountExclTax: string;
};

export function validateExpenseInput(form: ExpenseForm) {
  const errors: Partial<Record<keyof ExpenseForm, string>> = {};
  const title = form.title.trim();
  const amount = Number(form.amountExclTax);

  if (!title) {
    errors.title = '件名を入力してください。';
  } else if (title.length > 50) {
    errors.title = '件名は50文字以内で入力してください。';
  }
  if (!form.applicantName.trim()) {
    errors.applicantName = '申請者名を入力してください。';
  }
  if (!Number.isInteger(amount) || amount < 1 || amount > 1_000_000) {
    errors.amountExclTax = '税抜金額は1〜1,000,000円の整数で入力してください。';
  }

  return errors;
}
