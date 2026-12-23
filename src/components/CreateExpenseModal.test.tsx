import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createExpense } from '../api/expenses';
import CreateExpenseModal from './CreateExpenseModal';

vi.mock('../api/expenses');

const createExpenseMock = vi.mocked(createExpense);

beforeEach(() => {
  createExpenseMock.mockReset();
  createExpenseMock.mockResolvedValue({
    id: 'expense-1',
    title: '電車代',
    applicantName: '田中',
    category: 'travel',
    amountExclTax: 100,
    taxRate: 0.1,
    status: 'pending',
    appliedAt: '2026-12-24',
  });
});

describe('新規経費申請モーダル', () => {
  it('税抜金額100円で申請APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    await user.type(screen.getByLabelText('件名'), '電車代');
    await user.type(screen.getByLabelText('申請者名'), '田中');
    await user.type(screen.getByLabelText('税抜金額'), '100');
    await user.click(screen.getByRole('button', { name: '申請を送信' }));

    expect(createExpenseMock).toHaveBeenCalledWith({
      title: '電車代',
      applicantName: '田中',
      category: 'travel',
      amountExclTax: 100,
      taxRate: 0.1,
      memo: undefined,
    });
    expect(createExpenseMock).toHaveBeenCalledTimes(1);
  });

  it('税抜金額200円で申請APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    await user.type(screen.getByLabelText('件名'), '電車代');
    await user.type(screen.getByLabelText('申請者名'), '田中');
    await user.type(screen.getByLabelText('税抜金額'), '200');
    await user.click(screen.getByRole('button', { name: '申請を送信' }));

    expect(createExpenseMock).toHaveBeenCalledWith({
      title: '電車代',
      applicantName: '田中',
      category: 'travel',
      amountExclTax: 200,
      taxRate: 0.1,
      memo: undefined,
    });
    expect(createExpenseMock).toHaveBeenCalledTimes(1);
  });

  it('税抜金額300円で申請APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    await user.type(screen.getByLabelText('件名'), '電車代');
    await user.type(screen.getByLabelText('申請者名'), '田中');
    await user.type(screen.getByLabelText('税抜金額'), '300');
    await user.click(screen.getByRole('button', { name: '申請を送信' }));

    expect(createExpenseMock).toHaveBeenCalledWith({
      title: '電車代',
      applicantName: '田中',
      category: 'travel',
      amountExclTax: 300,
      taxRate: 0.1,
      memo: undefined,
    });
    expect(createExpenseMock).toHaveBeenCalledTimes(1);
  });

  it('税率8%とメモを付けて申請APIを呼ぶ', async () => {
    const user = userEvent.setup();
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    await user.type(screen.getByLabelText('件名'), '電車代');
    await user.type(screen.getByLabelText('申請者名'), '田中');
    await user.type(screen.getByLabelText('税抜金額'), '100');
    await user.selectOptions(screen.getByLabelText('税率'), '0.08');
    await user.type(screen.getByLabelText('メモ'), '往復分');
    await user.click(screen.getByRole('button', { name: '申請を送信' }));

    expect(createExpenseMock).toHaveBeenCalledWith({
      title: '電車代',
      applicantName: '田中',
      category: 'travel',
      amountExclTax: 100,
      taxRate: 0.08,
      memo: '往復分',
    });
    expect(createExpenseMock).toHaveBeenCalledTimes(1);
  });

  it('税抜金額が空欄なら申請APIを呼ばない', async () => {
    const user = userEvent.setup();
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    await user.type(screen.getByLabelText('件名'), '電車代');
    await user.type(screen.getByLabelText('申請者名'), '田中');
    await user.click(screen.getByRole('button', { name: '申請を送信' }));

    expect(createExpenseMock).toHaveBeenCalledTimes(0);
  });

  it('税抜金額が0円なら申請APIを呼ばない', async () => {
    const user = userEvent.setup();
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    await user.type(screen.getByLabelText('件名'), '電車代');
    await user.type(screen.getByLabelText('申請者名'), '田中');
    await user.type(screen.getByLabelText('税抜金額'), '0');
    await user.click(screen.getByRole('button', { name: '申請を送信' }));

    expect(createExpenseMock).toHaveBeenCalledTimes(0);
  });

  it('税抜金額が1,000,001円なら申請APIを呼ばない', async () => {
    const user = userEvent.setup();
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    await user.type(screen.getByLabelText('件名'), '電車代');
    await user.type(screen.getByLabelText('申請者名'), '田中');
    await user.type(screen.getByLabelText('税抜金額'), '1000001');
    await user.click(screen.getByRole('button', { name: '申請を送信' }));

    expect(createExpenseMock).toHaveBeenCalledTimes(0);
  });

  it('ダイアログに幅と角丸のクラスが付く', () => {
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    expect(screen.getByRole('dialog')).toHaveClass('w-full', 'max-w-lg', 'rounded-2xl');
  });

  it('税込金額の初期表示が2番目のspanに入る', () => {
    const { container } = render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    expect(container.querySelector('fieldset > div > span:nth-child(2)')).toHaveTextContent('—');
  });

  it('税抜金額を1桁入力するたびに入力値が変わる', async () => {
    const user = userEvent.setup();
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);
    const amount = screen.getByLabelText('税抜金額');

    await user.type(amount, '1');
    expect(amount).toHaveValue(1);
    await user.type(amount, '2');
    expect(amount).toHaveValue(12);
    await user.type(amount, '3');
    expect(amount).toHaveValue(123);
  });

  it('メモ欄に縦方向のリサイズクラスが付く', () => {
    render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    expect(screen.getByLabelText('メモ')).toHaveClass('resize-y');
    expect(screen.getByLabelText('メモ')).toHaveAttribute('rows', '2');
  });

  it('初期表示がスナップショットと一致する', () => {
    const { container } = render(<CreateExpenseModal onClose={vi.fn()} onCreated={vi.fn()} />);

    expect(container).toMatchSnapshot();
  });
});
