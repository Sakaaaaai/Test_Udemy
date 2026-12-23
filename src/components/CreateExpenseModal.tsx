import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createExpense } from '../api/expenses';
import type { Expense, ExpenseCategory, TaxRate } from '../types/expense';
import { calcTotal, formatYen, validateExpenseInput } from '../utils/expenseMath';
import { categoryLabels } from './expenseLabels';
import { useDialog } from './useDialog';

type Props = {
  onClose: () => void;
  onCreated: (expense: Expense) => void;
};

type Errors = ReturnType<typeof validateExpenseInput>;

export default function CreateExpenseModal({ onClose, onCreated }: Props) {
  const [amount, setAmount] = useState('');
  const [taxRate, setTaxRate] = useState<TaxRate>(0.1);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const requestInProgress = useRef(false);
  const dialogRef = useDialog(onClose, submitting);
  const amountNumber = Number(amount);
  const canPreview = Number.isInteger(amountNumber) && amountNumber >= 1 && amountNumber <= 1_000_000;

  function fieldError(name: keyof Errors) {
    return {
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    };
  }

  function errorText(name: keyof Errors) {
    return errors[name] && <p id={`${name}-error`} className="mt-1.5 text-sm text-red-700">{errors[name]}</p>;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestInProgress.current) return;

    const data = new FormData(event.currentTarget);
    const title = String(data.get('title')).trim();
    const applicantName = String(data.get('applicantName')).trim();
    const nextErrors = validateExpenseInput({ title, applicantName, amountExclTax: amount });
    setErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length > 0) return;

    requestInProgress.current = true;
    setSubmitting(true);
    try {
      const expense = await createExpense({
        title,
        applicantName,
        amountExclTax: amountNumber,
        category: data.get('category') as ExpenseCategory,
        taxRate,
        memo: String(data.get('memo')).trim() || undefined,
      });
      onCreated(expense);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '経費を申請できませんでした。');
    } finally {
      requestInProgress.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="overlay grid place-items-center p-3 sm:p-6">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="create-title" tabIndex={-1}
        className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl outline-none sm:p-7">
        <h2 id="create-title" className="mb-5 text-xl font-bold tracking-tight">新規経費申請</h2>
        <form onSubmit={handleSubmit} noValidate>
          <fieldset disabled={submitting} className="min-w-0 space-y-4">
            <div>
              <label htmlFor="title" className="field-label">件名</label>
              <input id="title" name="title" required className="field" {...fieldError('title')} />
              {errorText('title')}
            </div>
            <div>
              <label htmlFor="applicantName" className="field-label">申請者名</label>
              <input id="applicantName" name="applicantName" required className="field" {...fieldError('applicantName')} />
              {errorText('applicantName')}
            </div>
            <div>
              <label htmlFor="category" className="field-label">カテゴリ</label>
              <select id="category" name="category" className="field">
                {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
              <div>
                <label htmlFor="amountExclTax" className="field-label">税抜金額</label>
                <input id="amountExclTax" name="amountExclTax" type="number" inputMode="numeric" required
                  min={1} max={1_000_000} value={amount} onChange={(event) => setAmount(event.target.value)}
                  className="field" {...fieldError('amountExclTax')} />
                {errorText('amountExclTax')}
              </div>
              <div>
                <label htmlFor="taxRate" className="field-label">税率</label>
                <select id="taxRate" name="taxRate" value={taxRate} className="field"
                  onChange={(event) => setTaxRate(Number(event.target.value) as TaxRate)}>
                  <option value={0.1}>10%</option>
                  <option value={0.08}>8%</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-2.5 text-emerald-900">
              <span className="text-sm font-medium">税込金額</span>
              <span className="font-semibold tabular-nums">{canPreview ? formatYen(calcTotal(amountNumber, taxRate)) : '—'}</span>
            </div>
            <div>
              <label htmlFor="memo" className="field-label">メモ</label>
              <textarea id="memo" name="memo" rows={2} className="field resize-y" />
            </div>
          </fieldset>
          {error && <p role="alert" className="error-message mt-4">{error}</p>}
          <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4">
            <button type="button" className="button button-secondary" onClick={onClose} disabled={submitting}>キャンセル</button>
            <button type="submit" className="button button-primary" disabled={submitting}>
              {submitting ? '送信中…' : '申請を送信'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
