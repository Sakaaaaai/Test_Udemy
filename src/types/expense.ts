export type ExpenseStatus = 'draft' | 'pending' | 'approved' | 'rejected';
export type ExpenseCategory = 'travel' | 'entertainment' | 'supplies' | 'other';
export type TaxRate = 0.08 | 0.1;

export interface MonthlyReport {
  month: string;
  budget: number;
  spent: number;
  byCategory: Record<ExpenseCategory, number>;
}

export interface Expense {
  id: string;
  title: string;
  applicantName: string;
  category: ExpenseCategory;
  amountExclTax: number; /* 税抜金額（正の整数） */
  taxRate: TaxRate;
  status: ExpenseStatus;
  appliedAt: string; /* ISO 8601 (YYYY-MM-DD) */
  memo?: string;
}

export interface CreateExpenseInput {
  title: string;
  applicantName: string;
  category: ExpenseCategory;
  amountExclTax: number;
  taxRate: TaxRate;
  memo?: string;
}
