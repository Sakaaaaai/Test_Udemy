import type { Expense } from '../types/expense';
import { formatYen, sumTotals } from '../utils/expenseMath';

export default function ExpenseSummaryCards({ expenses }: { expenses: Expense[] }) {
  const pendingCount = expenses.filter(({ status }) => status === 'pending').length;
  const cards = [
    { label: '件数', value: `${expenses.length}件` },
    { label: '承認待ち件数', value: `${pendingCount}件` },
    { label: '税込合計', value: formatYen(sumTotals(expenses)) },
  ];

  return (
    <dl className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3 sm:gap-4">
      {cards.map(({ label, value }) => (
        <div key={label} className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 shadow-xs sm:p-5">
          <dt className="text-xs font-medium text-slate-600 sm:text-sm">{label}</dt>
          <dd className="mt-2 text-base font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-3xl">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
