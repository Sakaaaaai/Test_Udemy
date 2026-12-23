import type { ExpenseCategory, ExpenseStatus } from '../types/expense';

export const categoryLabels: Record<ExpenseCategory, string> = {
  travel: '交通費',
  entertainment: '交際費',
  supplies: '備品費',
  other: 'その他',
};

export const statusLabels: Record<ExpenseStatus, string> = {
  draft: '下書き',
  pending: '承認待ち',
  approved: '承認済み',
  rejected: '差し戻し',
};
