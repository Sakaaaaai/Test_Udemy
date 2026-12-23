import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchExpenses } from '../api/expenses';
import type { Expense } from '../types/expense';
import ExpenseListPage from './ExpenseListPage';

vi.mock('../api/expenses');
vi.mock('./ExpenseSummaryCards', () => ({
  default: () => <div>集計欄</div>,
}));
vi.mock('./CreateExpenseModal', () => ({
  default: ({ onCreated }: { onCreated: (expense: Expense) => void }) => (
    <button type="button" onClick={() => onCreated({
      id: 'expense-1',
      title: '電車代',
      applicantName: '田中',
      category: 'travel',
      amountExclTax: 100,
      taxRate: 0.1,
      status: 'pending',
      appliedAt: '2026-12-24',
    })}>
      申請完了
    </button>
  ),
}));

const fetchExpensesMock = vi.mocked(fetchExpenses);

beforeEach(() => {
  localStorage.clear();
  fetchExpensesMock.mockReset();
  fetchExpensesMock.mockResolvedValue([]);
});

describe('経費一覧ページ', () => {
  it('初回表示で一覧取得APIを1回呼ぶ', async () => {
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    expect(fetchExpensesMock).toHaveBeenCalledWith(
      { q: '', status: undefined },
      expect.any(AbortSignal),
    );
    expect(fetchExpensesMock).toHaveBeenCalledTimes(1);
  });

  it('キーワード「電車」で一覧取得APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    await user.type(screen.getByRole('searchbox', { name: 'キーワード検索' }), '電車');

    await waitFor(() => {
      expect(fetchExpensesMock).toHaveBeenCalledWith(
        { q: '電車', status: undefined },
        expect.any(AbortSignal),
      );
      expect(fetchExpensesMock).toHaveBeenCalledTimes(2);
    });
  });

  it('キーワード「地下鉄」で一覧取得APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    await user.type(screen.getByRole('searchbox', { name: 'キーワード検索' }), '地下鉄');

    await waitFor(() => {
      expect(fetchExpensesMock).toHaveBeenCalledWith(
        { q: '地下鉄', status: undefined },
        expect.any(AbortSignal),
      );
      expect(fetchExpensesMock).toHaveBeenCalledTimes(2);
    });
  });

  it('キーワード「バス」で一覧取得APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    await user.type(screen.getByRole('searchbox', { name: 'キーワード検索' }), 'バス');

    await waitFor(() => {
      expect(fetchExpensesMock).toHaveBeenCalledWith(
        { q: 'バス', status: undefined },
        expect.any(AbortSignal),
      );
      expect(fetchExpensesMock).toHaveBeenCalledTimes(2);
    });
  });

  it('承認待ちを選ぶと一覧取得APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    await user.selectOptions(screen.getByLabelText('ステータス'), 'pending');

    expect(fetchExpensesMock).toHaveBeenCalledWith(
      { q: '', status: 'pending' },
      expect.any(AbortSignal),
    );
    expect(fetchExpensesMock).toHaveBeenCalledTimes(2);
  });

  it('承認済みを選ぶと一覧取得APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    await user.selectOptions(screen.getByLabelText('ステータス'), 'approved');

    expect(fetchExpensesMock).toHaveBeenCalledWith(
      { q: '', status: 'approved' },
      expect.any(AbortSignal),
    );
    expect(fetchExpensesMock).toHaveBeenCalledTimes(2);
  });

  it('差し戻しを選ぶと一覧取得APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    await user.selectOptions(screen.getByLabelText('ステータス'), 'rejected');

    expect(fetchExpensesMock).toHaveBeenCalledWith(
      { q: '', status: 'rejected' },
      expect.any(AbortSignal),
    );
    expect(fetchExpensesMock).toHaveBeenCalledTimes(2);
  });

  it('ステータスを選ぶと固定のキーで保存する', async () => {
    const user = userEvent.setup();
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    await user.selectOptions(screen.getByLabelText('ステータス'), 'draft');

    expect(localStorage.getItem('expense_filter')).toBe('draft');
  });

  it('ページのメイン領域に幅と余白のクラスが付く', async () => {
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    expect(screen.getByRole('main')).toHaveClass('max-w-6xl', 'space-y-5', 'px-4', 'sm:px-8');
  });

  it('ヘッダー直下のdivの2番目の子要素にサービス名が入る', async () => {
    const { container } = render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    expect(container.querySelector('header > div > span:nth-child(2)')).toHaveTextContent('ExpenseMini');
  });

  it('申請完了の通知を受け取ると一覧取得APIを再度呼ぶ', async () => {
    const user = userEvent.setup();
    render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    await user.click(screen.getByRole('button', { name: '新規申請' }));
    await user.click(screen.getByRole('button', { name: '申請完了' }));

    expect(fetchExpensesMock).toHaveBeenCalledTimes(2);
  });

  it('一覧の表示がスナップショットと一致する', async () => {
    const { container } = render(<ExpenseListPage />);
    await screen.findByText('該当する経費はありません');

    expect(container).toMatchSnapshot();
  });
});
