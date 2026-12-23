import { useRef, useState } from 'react';
import { approveExpense, rejectExpense } from '../api/expenses';
import type { Expense } from '../types/expense';
import { calcTax, calcTotal, formatYen } from '../utils/expenseMath';
import { categoryLabels } from './expenseLabels';
import { ExpenseStatusBadge } from './ExpenseTable';
import { useDialog } from './useDialog';

type Props = {
  expense: Expense;
  onClose: () => void;
  onUpdated: (expense: Expense) => void;
};

export default function ExpenseDetailDrawer({ expense, onClose, onUpdated }: Props) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const requestInProgress = useRef(false);
  const dialogRef = useDialog(onClose, processing);

  async function update(action: 'approve' | 'reject') {
    if (requestInProgress.current) return;

    requestInProgress.current = true;
    setProcessing(true);
    setError('');
    try {
      const request = action === 'approve' ? approveExpense : rejectExpense;
      onUpdated(await request(expense.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '経費を更新できませんでした。');
    } finally {
      requestInProgress.current = false;
      setProcessing(false);
    }
  }

  const details = [
    { label: '申請ID', value: expense.id },
    { label: 'ステータス', value: <ExpenseStatusBadge status={expense.status} /> },
    { label: '件名', value: expense.title },
    { label: '申請者名', value: expense.applicantName },
    { label: 'カテゴリ', value: categoryLabels[expense.category] },
    { label: '申請日', value: expense.appliedAt },
    { label: '税抜金額', value: formatYen(expense.amountExclTax) },
    { label: '税率', value: `${Math.round(expense.taxRate * 100)}%` },
    { label: '消費税', value: formatYen(calcTax(expense.amountExclTax, expense.taxRate)) },
    { label: '税込金額', value: formatYen(calcTotal(expense.amountExclTax, expense.taxRate)) },
  ];

  return (
    <div className="overlay flex justify-end">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="detail-title" tabIndex={-1}
        className="drawer relative flex h-full w-full max-w-md flex-col bg-white shadow-xl outline-none">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-b from-emerald-50/20 to-transparent" />
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-7">
          <h2 id="detail-title" className="text-xl font-bold tracking-tight">経費申請の詳細</h2>
          <button type="button" className="button button-secondary relative z-30" disabled={processing} onClick={onClose}>閉じる</button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-7">
          <dl className="divide-y divide-slate-100 text-sm">
            {details.map(({ label, value }) => (
              <div key={label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-start gap-3 py-3">
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-medium wrap-anywhere tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <dl className="mt-4 rounded-lg bg-slate-50 p-4 text-sm">
            <dt className="font-semibold text-slate-700">メモ</dt>
            <dd className="mt-2 wrap-anywhere whitespace-pre-wrap text-slate-700">{expense.memo || '—'}</dd>
          </dl>
          {error && <p role="alert" className="error-message mt-4">{error}</p>}
        </div>
        {expense.status === 'pending' && (
          <footer className="relative z-10 flex justify-end gap-2 border-t border-slate-200 px-5 py-4 sm:px-7">
            <button type="button" className="button button-secondary" disabled={processing} onClick={() => void update('reject')}>
              差し戻す
            </button>
            <button type="button" className="button button-primary" disabled={processing} onClick={() => void update('approve')}>
              承認する
            </button>
          </footer>
        )}
        {processing && (
          <div role="status" className="absolute inset-0 z-40 grid place-items-center bg-slate-900/20">
            <span className="rounded-lg bg-white px-4 py-2.5 text-sm font-semibold shadow">処理中…</span>
          </div>
        )}
      </div>
    </div>
  );
}
