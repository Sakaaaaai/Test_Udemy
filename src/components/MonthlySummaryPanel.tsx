import { useEffect, useState } from 'react';
import type { ExpenseCategory, MonthlyReport } from '../types/expense';
import { categoryLabels } from './expenseLabels';

export default function MonthlySummaryPanel() {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [showApprovalGuide, setShowApprovalGuide] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    setLoading(true);
    setError('');

    fetch('/api/reports/monthly', { signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('月次経費レポートを取得できませんでした。');
        }

        const data = (await response.json()) as MonthlyReport;
        if (!signal.aborted) setReport(data);
      })
      .catch(() => {
        if (!signal.aborted) setError('月次経費レポートを取得できませんでした。');
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  const today = new Date();
  const closingDay = 25;
  const daysUntilClosing = closingDay - today.getDate();
  let closingMessage = `締め日まであと${daysUntilClosing}日です。`;
  let closingClass = 'border-slate-200 bg-slate-50 text-slate-700';

  if (daysUntilClosing === 0) {
    closingMessage = '本日が締め日です。';
    closingClass = 'border-amber-200 bg-amber-50 text-amber-900';
  } else if (daysUntilClosing < 0) {
    closingMessage = `締め日を${Math.abs(daysUntilClosing)}日過ぎています。`;
    closingClass = 'border-red-200 bg-red-50 text-red-800';
  }

  const role = localStorage.getItem('expense_user_role') ?? 'member';
  const canApprove = role === 'admin';

  let budgetPercent = 0;
  if (report && report.budget > 0) {
    budgetPercent = (report.spent / report.budget) * 100;
  } else if (report && report.spent > 0) {
    budgetPercent = Infinity;
  }

  let budgetLevel = '正常';
  let budgetBarClass = 'bg-emerald-600';
  if (budgetPercent > 100) {
    budgetLevel = '超過';
    budgetBarClass = 'bg-red-600';
  } else if (budgetPercent >= 80) {
    budgetLevel = '注意';
    budgetBarClass = 'bg-amber-600';
  }

  const budgetPercentLabel = Number.isFinite(budgetPercent)
    ? `${Number(budgetPercent.toFixed(1))}%`
    : '—';

  function formatYen(amount: number) {
    const rounded = Math.round(amount);
    const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${rounded < 0 ? '-' : ''}¥${digits}`;
  }

  return (
    <section
      aria-labelledby="monthly-report-heading"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 sm:px-6">
        <h2 id="monthly-report-heading" className="text-lg font-bold tracking-tight">
          月次経費レポート
        </h2>
        {!loading && !error && report && (
          <p className="text-sm font-medium text-slate-600 tabular-nums">
            {report.month.replace('-', '年')}月
          </p>
        )}
      </div>

      {loading && (
        <p role="status" className="px-5 py-5 text-sm text-slate-600 sm:px-6">
          月次経費レポートを読み込み中…
        </p>
      )}

      {error && (
        <div className="px-5 py-5 sm:px-6">
          <div className="error-message flex flex-wrap items-center justify-between gap-3">
            <p role="alert">{error}</p>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              再試行
            </button>
          </div>
        </div>
      )}

      {!loading && !error && report && (
        <div className="space-y-5 px-5 py-5 sm:px-6">
          <div className="grid gap-5 md:grid-cols-2 md:gap-8">
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-700">予算達成率</h3>
                <span className="text-xl font-semibold tabular-nums">{budgetPercentLabel}</span>
              </div>
              <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${budgetBarClass}`}
                  style={{ width: `${Math.max(0, Math.min(budgetPercent, 100))}%` }}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-slate-600">
                <p>
                  支出 <strong className="ml-1 text-slate-900 tabular-nums">{formatYen(report.spent)}</strong>
                </p>
                <p>
                  予算 <strong className="ml-1 text-slate-900 tabular-nums">{formatYen(report.budget)}</strong>
                </p>
              </div>

              {budgetLevel === '正常' && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  予算の利用状況は正常です。
                </p>
              )}
              {budgetLevel === '注意' && (
                <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  注意：支出が予算の80%以上に達しています。
                </p>
              )}
              {budgetLevel === '超過' && (
                <p role="alert" className="error-message">
                  超過：支出が予算を{formatYen(report.spent - report.budget)}超えています。
                </p>
              )}
            </div>

            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-700">カテゴリ別内訳</h3>
              <ul className="mt-3 space-y-2.5">
                {(Object.keys(categoryLabels) as ExpenseCategory[]).map((category) => {
                  const amount = report.byCategory[category];
                  const share = report.spent > 0 ? (amount / report.spent) * 100 : 0;

                  return (
                    <li key={category} className="space-y-1">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-slate-700">{categoryLabels[category]}</span>
                        <span className="font-medium tabular-nums">{formatYen(amount)}</span>
                      </div>
                      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.max(0, Math.min(share, 100))}%` }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className={`rounded-lg border px-4 py-3 ${closingClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">申請締め日（毎月{closingDay}日）</h3>
                <p className="mt-1 text-sm">{closingMessage}</p>
              </div>
              {canApprove && (
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setShowApprovalGuide(true)}
                >
                  承認待ちを確認
                </button>
              )}
            </div>
            {canApprove && showApprovalGuide && (
              <p className="mt-3 border-t border-current/20 pt-3 text-sm" aria-live="polite">
                承認待ちの申請は、経費一覧の「ステータス」で「承認待ち」を選ぶと確認できます。
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
