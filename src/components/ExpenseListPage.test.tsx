import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../mocks/server';
import ExpenseListPage from './ExpenseListPage';

const expensesUrl = '*/api/expenses';
const firstExpense = '新幹線代（東京-大阪）';
const newExpense = '研修会場へのバス代';

async function openCreateDialog() {
  const user = userEvent.setup();
  render(<ExpenseListPage />);
  await screen.findByRole('rowheader', { name: firstExpense });
  await user.click(screen.getByRole('button', { name: '新規申請' }));
  const dialog = within(screen.getByRole('dialog', { name: '新規経費申請' }));
  const submit = dialog.getByRole('button', { name: '申請を送信' });
  return { user, dialog, submit };
}

async function fillCreateDialog() {
  const form = await openCreateDialog();
  const { user, dialog } = form;
  await user.type(dialog.getByLabelText('件名'), newExpense);
  await user.type(dialog.getByLabelText('申請者名'), '田中');
  await user.type(dialog.getByLabelText('税抜金額'), '1200');
  return form;
}

it('経費一覧が表示され、件数・承認待ち件数・税込合計が合う', async () => {
  render(<ExpenseListPage />);

  const row = await screen.findByRole('row', { name: /新幹線代/ });
  expect(within(row).getByRole('cell', { name: '¥29,700' })).toBeVisible();
  expect(screen.getAllByRole('rowheader')).toHaveLength(10);
  expect(screen.getAllByRole('definition').map((value) => value.textContent))
    .toEqual(['10件', '3件', '¥107,075']);
});

it('キーワードとステータスで絞り込め、選んだステータスは開き直しても残る', async () => {
  const user = userEvent.setup();
  const { unmount } = render(<ExpenseListPage />);
  await screen.findByRole('rowheader', { name: firstExpense });
  const titles = () => screen.getAllByRole('rowheader').map((row) => row.textContent);

  await user.type(screen.getByRole('searchbox', { name: 'キーワード検索' }), '唐沢');
  await waitFor(() => expect(titles()).toEqual(['クライアント会食費', '訪問先への手土産']));

  await user.selectOptions(screen.getByLabelText('ステータス'), '承認済み');
  await waitFor(() => expect(titles()).toEqual(['訪問先への手土産']));

  unmount();
  render(<ExpenseListPage />);
  await waitFor(() => {
    expect(titles()).toEqual(['検証用モニター購入', '訪問先への手土産', '取材先への電車代']);
  });
});

it('入力に不備があればエラーが表示され、申請は送信されない', async () => {
  let submissions = 0;
  server.use(http.post(expensesUrl, () => { submissions += 1; }));
  const { user, dialog, submit } = await openCreateDialog();

  await user.click(submit);

  expect(dialog.getByLabelText('件名')).toHaveAccessibleDescription('件名を入力してください。');
  expect(dialog.getByLabelText('申請者名')).toHaveAccessibleDescription('申請者名を入力してください。');
  expect(dialog.getByLabelText('税抜金額'))
    .toHaveAccessibleDescription('税抜金額は1〜1,000,000円の整数で入力してください。');

  await user.type(dialog.getByLabelText('件名'), newExpense);
  await user.type(dialog.getByLabelText('申請者名'), '田中');
  await user.type(dialog.getByLabelText('税抜金額'), '1000001');
  await user.click(submit);

  expect(dialog.getByLabelText('件名')).not.toHaveAccessibleDescription();
  expect(dialog.getByLabelText('税抜金額'))
    .toHaveAccessibleDescription('税抜金額は1〜1,000,000円の整数で入力してください。');
  expect(submit).toBeEnabled();
  expect(submissions).toBe(0);
});

it('申請に成功するとモーダルが閉じ、入力した内容が一覧の先頭と詳細に反映される', async () => {
  const { user, dialog, submit } = await fillCreateDialog();
  await user.selectOptions(dialog.getByLabelText('カテゴリ'), 'その他');
  await user.selectOptions(dialog.getByLabelText('税率'), '8%');
  await user.type(dialog.getByLabelText('メモ'), '2名分');

  await user.click(submit);

  const title = await screen.findByRole('rowheader', { name: newExpense });
  expect(screen.getAllByRole('rowheader')[0]).toBe(title);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByText('経費を申請しました')).toBeVisible();
  const row = within(screen.getByRole('row', { name: /研修会場へのバス代/ }));
  expect(row.getByRole('cell', { name: 'その他' })).toBeVisible();
  expect(row.getByRole('cell', { name: '¥1,296' })).toBeVisible();

  await user.click(row.getByRole('button', { name: `${newExpense}の詳細` }));

  expect(within(screen.getByRole('dialog')).getByText('2名分')).toBeVisible();
});

it('送信中に連打しても申請は一覧に1行だけ表示される', async () => {
  let submissions = 0;
  let finishRequest: () => void = () => {};
  const waiting = new Promise<void>((resolve) => {
    finishRequest = resolve;
  });
  server.use(http.post(expensesUrl, async () => {
    submissions += 1;
    await waiting;
  }));
  const { user, dialog, submit } = await fillCreateDialog();

  // 送信ボタンが無効になる前に届くクリックも再現する。
  act(() => {
    fireEvent.click(submit);
    fireEvent.click(submit);
  });
  const sending = dialog.getByRole('button', { name: '送信中…' });
  expect(sending).toBeDisabled();
  await user.dblClick(sending);
  finishRequest();

  const rows = await screen.findAllByRole('row', { name: /研修会場へのバス代/ });
  expect(rows).toHaveLength(1);
  expect(submissions).toBe(1);
});

it('申請が500で失敗するとエラーと入力が残り、再送で成功する', async () => {
  server.use(http.post(expensesUrl, () => HttpResponse.json({}, { status: 500 }), { once: true }));
  const { user, dialog, submit } = await fillCreateDialog();

  await user.click(submit);

  expect(await dialog.findByRole('alert')).toHaveTextContent('経費を申請できませんでした。');
  expect(dialog.getByLabelText('件名')).toHaveValue(newExpense);
  expect(dialog.getByLabelText('申請者名')).toHaveValue('田中');
  expect(dialog.getByLabelText('税抜金額')).toHaveValue(1200);
  expect(screen.queryByRole('rowheader', { name: newExpense })).not.toBeInTheDocument();

  await user.click(dialog.getByRole('button', { name: '申請を送信' }));

  expect(await screen.findByRole('rowheader', { name: newExpense })).toBeVisible();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByText('経費を申請しました')).toBeVisible();
});

it('一覧取得が500で失敗しても再試行で一覧が表示される', async () => {
  server.use(http.get(expensesUrl, () => HttpResponse.json({}, { status: 500 }), { once: true }));
  const user = userEvent.setup();
  render(<ExpenseListPage />);

  const error = await screen.findByRole('alert');
  expect(error).toHaveTextContent('経費の一覧を取得できませんでした。');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();

  await user.click(within(error).getByRole('button', { name: '再試行' }));

  expect(await screen.findByRole('rowheader', { name: firstExpense })).toBeVisible();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
