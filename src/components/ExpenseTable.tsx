import type { Expense, ExpenseStatus } from '../types/expense';
import { calcTotal, formatYen } from '../utils/expenseMath';
import { categoryLabels, statusLabels } from './expenseLabels';

const statusColors: Record<ExpenseStatus, string> = {
  draft: 'bg-slate-100 text-slate-700',
  pending: 'bg-amber-100 text-amber-900',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-rose-100 text-rose-900',
};

export function ExpenseStatusBadge({ status }: { status: ExpenseStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusColors[status]}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {statusLabels[status]}
    </span>
  );
}

type Props = {
  expenses: Expense[];
  onOpen: (expense: Expense) => void;
};

export default function ExpenseTable({ expenses, onOpen }: Props) {
  return (
    <div role="region" aria-label="経費一覧の表" tabIndex={0} className="relative overflow-x-auto focus-visible:-outline-offset-2">
      <table className="w-full min-w-[780px] text-left text-sm">
        <thead className="border-y border-slate-200 bg-slate-50 text-xs font-semibold whitespace-nowrap text-slate-600">
          <tr>
            <th scope="col" className="px-5 py-3 sm:px-6">件名</th>
            <th scope="col" className="px-3 py-3">申請者</th>
            <th scope="col" className="px-3 py-3">カテゴリ</th>
            <th scope="col" className="px-3 py-3 text-right">税込金額</th>
            <th scope="col" className="px-3 py-3">ステータス</th>
            <th scope="col" className="px-3 py-3">申請日</th>
            <th scope="col" className="px-5 py-3 text-right sm:px-6"><span className="sr-only">操作</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {expenses.map((expense) => (
            <tr key={expense.id} className="hover:bg-slate-50">
              <th scope="row" className="max-w-80 px-5 py-3 font-semibold wrap-anywhere sm:px-6">{expense.title}</th>
              <td className="px-3 py-3 whitespace-nowrap text-slate-700">{expense.applicantName}</td>
              <td className="px-3 py-3 whitespace-nowrap text-slate-700">{categoryLabels[expense.category]}</td>
              <td className="px-3 py-3 text-right font-semibold whitespace-nowrap tabular-nums">
                {formatYen(calcTotal(expense.amountExclTax, expense.taxRate))}
              </td>
              <td className="px-3 py-3 whitespace-nowrap"><ExpenseStatusBadge status={expense.status} /></td>
              <td className="px-3 py-3 whitespace-nowrap text-slate-600 tabular-nums">{expense.appliedAt}</td>
              <td className="px-5 py-3 text-right whitespace-nowrap sm:px-6">
                <button type="button" className="button button-secondary" aria-label={`${expense.title}の詳細`}
                  onClick={() => onOpen(expense)}>
                  詳細
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
