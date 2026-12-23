import { http, HttpResponse } from 'msw';
import { afterEach, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { worker } from '../mocks/browser';
import { resetMockExpenses } from '../mocks/handlers';
import ExpenseListPage from './ExpenseListPage';

const expensesUrl = '*/api/expenses';
const firstExpense = '新幹線代（東京-大阪）';
const newExpense = '研修会場へのバス代';

afterEach(() => {
  worker.resetHandlers();
  resetMockExpenses();
  localStorage.clear();
});

async function openCreateDialog() {
  const screen = await render(<ExpenseListPage />);
  await expect.element(screen.getByRole('rowheader', { name: firstExpense })).toBeVisible();
  await screen.getByRole('button', { name: '新規申請' }).click();
  const dialog = screen.getByRole('dialog', { name: '新規経費申請' });
  const submit = dialog.getByRole('button', { name: '申請を送信' });
  return { screen, dialog, submit };
}

async function fillCreateDialog() {
  const form = await openCreateDialog();
  const { dialog } = form;
  await dialog.getByLabelText('件名').fill(newExpense);
  await dialog.getByLabelText('申請者名').fill('田中');
  await dialog.getByLabelText('税抜金額').fill('1200');
  return form;
}

it('経費一覧が表示され、件数・承認待ち件数・税込合計が合う', async () => {
  const screen = await render(<ExpenseListPage />);

  const row = screen.getByRole('row', { name: /新幹線代/ });
  const rowHeaders = screen.getByRole('rowheader');
  const totals = screen.getByRole('definition');
  await expect.element(row.getByRole('cell', { name: '¥29,700' })).toBeVisible();
  await expect.poll(() => rowHeaders.elements()).toHaveLength(10);
  await expect.poll(() => totals.elements().map((value) => value.textContent))
    .toEqual(['10件', '3件', '¥107,075']);
});

it('キーワードとステータスで絞り込め、選んだステータスは開き直しても残る', async () => {
  const screen = await render(<ExpenseListPage />);
  await expect.element(screen.getByRole('rowheader', { name: firstExpense })).toBeVisible();
  const rowHeaders = screen.getByRole('rowheader');
  const titles = () => rowHeaders.elements().map((row) => row.textContent);

  await screen.getByRole('searchbox', { name: 'キーワード検索' }).fill('唐沢');
  await expect.poll(titles).toEqual(['クライアント会食費', '訪問先への手土産']);

  await screen.getByLabelText('ステータス').selectOptions('承認済み');
  await expect.poll(titles).toEqual(['訪問先への手土産']);

  await screen.unmount();
  await render(<ExpenseListPage />);
  await expect.poll(titles).toEqual(['検証用モニター購入', '訪問先への手土産', '取材先への電車代']);
});

it('入力に不備があればエラーが表示され、申請は送信されない', async () => {
  let submissions = 0;
  worker.use(http.post(expensesUrl, () => { submissions += 1; }));
  const { dialog, submit } = await openCreateDialog();

  await submit.click();

  await expect.element(dialog.getByLabelText('件名')).toHaveAccessibleDescription('件名を入力してください。');
  await expect.element(dialog.getByLabelText('申請者名')).toHaveAccessibleDescription('申請者名を入力してください。');
  await expect.element(dialog.getByLabelText('税抜金額'))
    .toHaveAccessibleDescription('税抜金額は1〜1,000,000円の整数で入力してください。');

  await dialog.getByLabelText('件名').fill(newExpense);
  await dialog.getByLabelText('申請者名').fill('田中');
  await dialog.getByLabelText('税抜金額').fill('1000001');
  await submit.click();

  await expect.element(dialog.getByLabelText('件名')).not.toHaveAccessibleDescription();
  await expect.element(dialog.getByLabelText('税抜金額'))
    .toHaveAccessibleDescription('税抜金額は1〜1,000,000円の整数で入力してください。');
  await expect.element(submit).toBeEnabled();
  expect(submissions).toBe(0);
});

it('申請に成功するとモーダルが閉じ、入力した内容が一覧の先頭と詳細に反映される', async () => {
  const { screen, dialog, submit } = await fillCreateDialog();
  await dialog.getByLabelText('カテゴリ').selectOptions('その他');
  await dialog.getByLabelText('税率').selectOptions('8%');
  await dialog.getByLabelText('メモ').fill('2名分');

  await submit.click();

  await expect.element(screen.getByRole('rowheader').first()).toHaveAccessibleName(newExpense);
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(screen.getByText('経費を申請しました')).toBeVisible();
  const row = screen.getByRole('row', { name: /研修会場へのバス代/ });
  await expect.element(row.getByRole('cell', { name: 'その他' })).toBeVisible();
  await expect.element(row.getByRole('cell', { name: '¥1,296' })).toBeVisible();

  await row.getByRole('button', { name: `${newExpense}の詳細` }).click();

  await expect.element(screen.getByRole('dialog', { name: '経費申請の詳細' }).getByText('2名分')).toBeVisible();
});

it('送信中に連打しても申請は一覧に1行だけ表示される', async () => {
  let submissions = 0;
  let finishRequest: () => void = () => {};
  const waiting = new Promise<void>((resolve) => {
    finishRequest = resolve;
  });
  worker.use(http.post(expensesUrl, async () => {
    submissions += 1;
    await waiting;
  }));
  const { screen, dialog, submit } = await fillCreateDialog();

  await submit.dblClick();

  try {
    await expect.element(dialog.getByRole('button', { name: '送信中…' })).toBeDisabled();
  } finally {
    finishRequest();
  }
  const rows = screen.getByRole('row', { name: /研修会場へのバス代/ });
  await expect.poll(() => rows.elements()).toHaveLength(1);
  expect(submissions).toBe(1);
});

it('申請が500で失敗するとエラーと入力が残り、再送で成功する', async () => {
  worker.use(http.post(expensesUrl, () => HttpResponse.json({}, { status: 500 }), { once: true }));
  const { screen, dialog, submit } = await fillCreateDialog();

  await submit.click();

  await expect.element(dialog.getByRole('alert')).toHaveTextContent('経費を申請できませんでした。');
  await expect.element(dialog.getByLabelText('件名')).toHaveValue(newExpense);
  await expect.element(dialog.getByLabelText('申請者名')).toHaveValue('田中');
  await expect.element(dialog.getByLabelText('税抜金額')).toHaveValue(1200);
  await expect.element(screen.getByRole('rowheader', { name: newExpense })).not.toBeInTheDocument();

  await submit.click();

  await expect.element(screen.getByRole('rowheader', { name: newExpense })).toBeVisible();
  await expect.element(dialog).not.toBeInTheDocument();
  await expect.element(screen.getByText('経費を申請しました')).toBeVisible();
});

it('一覧取得が500で失敗しても再試行で一覧が表示される', async () => {
  worker.use(http.get(expensesUrl, () => HttpResponse.json({}, { status: 500 }), { once: true }));
  const screen = await render(<ExpenseListPage />);

  const error = screen.getByRole('alert');
  await expect.element(error.getByText('経費の一覧を取得できませんでした。')).toBeVisible();
  await expect.element(screen.getByRole('table')).not.toBeInTheDocument();

  await error.getByRole('button', { name: '再試行' }).click();

  await expect.element(screen.getByRole('rowheader', { name: firstExpense })).toBeVisible();
  await expect.element(error).not.toBeInTheDocument();
});

it('管理者で開くと、月次経費レポートに承認待ちの確認ボタンが表示される', async () => {
  localStorage.setItem('expense_user_role', 'admin');

  const screen = await render(<ExpenseListPage />);

  await expect.element(screen.getByRole('button', { name: '承認待ちを確認' })).toBeVisible();
});
