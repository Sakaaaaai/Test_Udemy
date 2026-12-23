import { useState } from 'react';
import { useMonthlyReport } from '../hooks/useMonthlyReport';
import type { ExpenseCategory } from '../types/expense';
import { formatYen } from '../utils/expenseMath';
import { closingDay, getBudgetStatus, getDeadlineStatus } from '../utils/monthlyReport';
import { categoryLabels } from './expenseLabels';

export type UserRole = 'member' | 'admin';

type Props = { role: UserRole; now: Date };

const closingClasses = {
  upcoming: 'border-slate-200 bg-slate-50 text-slate-700',
  today: 'border-amber-200 bg-amber-50 text-amber-900',
  past: 'border-red-200 bg-red-50 text-red-800',
};

const budgetBarClasses = {
  normal: 'bg-emerald-600',
  warning: 'bg-amber-600',
  over: 'bg-red-600',
};

export default function MonthlySummaryPanel({ role, now }: Props) {
  const { report, loading, error, retry } = useMonthlyReport();
  const [showApprovalGuide, setShowApprovalGuide] = useState(false);
  const canApprove = role === 'admin';

  const { status: deadlineStatus, days } = getDeadlineStatus(now);
  const closingMessages = {
    upcoming: `締め日まであと${days}日です。`,
    today: '本日が締め日です。',
    past: `締め日を${days}日過ぎています。`,
  };

  const { percent: budgetPercent, status: budgetStatus } = getBudgetStatus(report?.spent ?? 0, report?.budget ?? 0);
  const budgetPercentLabel = Number.isFinite(budgetPercent)
    ? `${Number(budgetPercent.toFixed(1))}%`
    : '—';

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
              onClick={retry}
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
                  className={`h-full rounded-full ${budgetBarClasses[budgetStatus]}`}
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

              {budgetStatus === 'normal' && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  予算の利用状況は正常です。
                </p>
              )}
              {budgetStatus === 'warning' && (
                <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  注意：支出が予算の80%以上に達しています。
                </p>
              )}
              {budgetStatus === 'over' && (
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

          <div className={`rounded-lg border px-4 py-3 ${closingClasses[deadlineStatus]}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">申請締め日（毎月{closingDay}日）</h3>
                <p className="mt-1 text-sm">{closingMessages[deadlineStatus]}</p>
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
