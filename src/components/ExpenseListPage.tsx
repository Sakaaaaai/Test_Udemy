import { useEffect, useState } from 'react';
import { fetchExpenses } from '../api/expenses';
import type { Expense, ExpenseStatus } from '../types/expense';
import CreateExpenseModal from './CreateExpenseModal';
import ExpenseDetailDrawer from './ExpenseDetailDrawer';
import ExpenseSummaryCards from './ExpenseSummaryCards';
import ExpenseTable from './ExpenseTable';
import MonthlySummaryPanel, { type UserRole } from './MonthlySummaryPanel';
import Toast from './Toast';
import { statusLabels } from './expenseLabels';

type StatusFilter = ExpenseStatus | 'all';

function readStatusFilter(): StatusFilter {
  const saved = localStorage.getItem('expense_filter');
  return saved && Object.hasOwn(statusLabels, saved) ? saved as ExpenseStatus : 'all';
}

export default function ExpenseListPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<StatusFilter>(readStatusFilter);
  const [role] = useState<UserRole>(() => {
    return localStorage.getItem('expense_user_role') === 'admin' ? 'admin' : 'member';
  });
  const [now] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState<Expense | 'create' | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setQ(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    localStorage.setItem('expense_filter', status);
  }, [status]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError('');

    fetchExpenses({ q, status: status === 'all' ? undefined : status }, signal)
      .then((results) => {
        if (!signal.aborted) setExpenses(results);
      })
      .catch((cause) => {
        if (!signal.aborted) {
          setError(cause instanceof Error ? cause.message : '経費の一覧を取得できませんでした。');
        }
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [q, status, revision]);

  function reload() {
    setRevision((value) => value + 1);
  }

  function finishUpdate(message: string) {
    setDialog(null);
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, message }));
    reload();
  }

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-15 max-w-6xl items-center gap-3 px-4 sm:px-8">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-emerald-700">
            <span className="flex h-4 w-3.5 flex-col justify-evenly rounded-xs border border-white px-0.5">
              <span className="h-px bg-white" />
              <span className="h-px bg-white" />
            </span>
          </span>
          <span className="text-lg font-bold tracking-tight">ExpenseMini</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:space-y-6 sm:px-8 sm:py-9">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">経費申請</h1>
          <button type="button" className="button button-primary" onClick={() => setDialog('create')}>
            <span aria-hidden="true" className="text-base leading-none">＋</span>新規申請
          </button>
        </div>

        <ExpenseSummaryCards expenses={error ? [] : expenses} />
        <MonthlySummaryPanel role={role} now={now} />

        <section aria-labelledby="expenses-heading" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="expenses-heading" className="text-lg font-bold tracking-tight">経費一覧</h2>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,17rem)_10rem]">
              <div>
                <label htmlFor="expense-search" className="field-label">キーワード検索</label>
                <input id="expense-search" type="search" value={search} placeholder="件名・申請者名"
                  onChange={(event) => setSearch(event.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="expense-status" className="field-label">ステータス</label>
                <select id="expense-status" value={status} className="field"
                  onChange={(event) => setStatus(event.target.value as StatusFilter)}>
                  <option value="all">すべて</option>
                  {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
            </div>
          </div>

          {loading && <p role="status" className="border-t border-slate-200 px-5 py-5 text-sm text-slate-600">読み込み中…</p>}
          {error && (
            <div role="alert" className="error-message mx-5 mb-5 flex flex-wrap items-center justify-between gap-3">
              <p>{error}</p>
              <button type="button" className="button button-secondary" onClick={reload}>再試行</button>
            </div>
          )}
          {!error && expenses.length > 0 && <ExpenseTable expenses={expenses} onOpen={setDialog} />}
          {!loading && !error && expenses.length === 0 && (
            <p className="border-t border-slate-200 px-5 py-10 text-center text-sm text-slate-600">該当する経費はありません</p>
          )}
        </section>
      </main>

      {dialog === 'create' && (
        <CreateExpenseModal onClose={() => setDialog(null)} onCreated={() => finishUpdate('経費を申請しました')} />
      )}
      {dialog && dialog !== 'create' && (
        <ExpenseDetailDrawer expense={dialog} onClose={() => setDialog(null)}
          onUpdated={(expense) => finishUpdate(expense.status === 'approved' ? '承認しました' : '差し戻しました')} />
      )}
      {toast && <Toast key={toast.id} message={toast.message} onDismiss={() => setToast(null)} />}
    </>
  );
}
