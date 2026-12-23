import { delay, http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { worker } from '../mocks/browser';
import { seedExpenses } from '../mocks/seed';
import ExpenseListPage from './ExpenseListPage';

const expensesUrl = '*/api/expenses';
const travelExpense = '新幹線代（東京-大阪）';

it('初期表示ではすべてのステータスの経費を表示する', async () => {
  const screen = await render(<ExpenseListPage />);

  await expect.element(screen.getByLabelText('ステータス')).toHaveValue('all');
  await expect.element(screen.getByRole('rowheader', { name: travelExpense })).toBeVisible();
  await expect.element(screen.getByRole('rowheader', { name: '検証用モニター購入' })).toBeVisible();
});

it('件名の一部で検索すると該当する経費だけが残る', async () => {
  const screen = await render(<ExpenseListPage />);
  await expect.element(screen.getByRole('rowheader', { name: travelExpense })).toBeVisible();
  worker.use(http.get(expensesUrl, async () => {
    await delay(30);
  }, { once: true }));

  await screen.getByRole('searchbox', { name: 'キーワード検索' }).fill('電車');
  await new Promise((resolve) => setTimeout(resolve, 380));

  expect(screen.getByRole('rowheader').elements().map((row) => row.textContent))
    .toEqual(['取材先への電車代']);
});

it('一覧の取得に失敗しても再試行で経費を表示する', async () => {
  worker.use(http.get(expensesUrl, () => HttpResponse.json({}, { status: 500 }), { once: true }));
  const screen = await render(<ExpenseListPage />);
  const error = screen.getByRole('alert');
  await expect.element(error.getByText('経費の一覧を取得できませんでした。')).toBeVisible();

  await error.getByRole('button', { name: '再試行' }).click();
  await expect.element(error).not.toBeInTheDocument();

  expect(screen.getByRole('rowheader', { name: travelExpense }).query()).toBeInTheDocument();
});

it('承認のトーストは表示されてから自動で消える', async () => {
  const screen = await render(<ExpenseListPage />);
  await screen.getByRole('button', { name: '来客用のミネラルウォーターの詳細' }).click();
  const drawer = screen.getByRole('dialog', { name: '経費申請の詳細' });
  await drawer.getByRole('button', { name: '承認する' }).click();

  const toast = screen.getByRole('status').filter({ hasText: '承認しました' });
  await expect.element(toast).toBeVisible();
  await new Promise((resolve) => setTimeout(resolve, 3500));

  expect(toast.query()).not.toBeInTheDocument();
});

it('検索に該当する経費がなければ空のメッセージを表示する', async () => {
  const screen = await render(<ExpenseListPage />);
  await expect.element(screen.getByRole('table')).toBeVisible();

  await screen.getByRole('searchbox', { name: 'キーワード検索' }).fill('航空券');

  await expect.element(screen.getByText('該当する経費はありません')).toBeVisible();
  await expect.element(screen.getByRole('table')).not.toBeInTheDocument();
});

it('保存した承認済みフィルターを一覧の初期表示に反映する', async () => {
  localStorage.setItem('expense_filter', 'approved');
  const approvedExpenses = seedExpenses.filter((expense) => expense.status === 'approved');
  worker.use(http.get(expensesUrl, ({ request }) => {
    if (!new URL(request.url).searchParams.has('q')) return HttpResponse.json(approvedExpenses);
  }));

  const screen = await render(<ExpenseListPage />);

  await expect.element(screen.getByLabelText('ステータス')).toHaveValue('approved');
  const rowHeaders = screen.getByRole('rowheader');
  await expect.poll(() => rowHeaders.elements().map((row) => row.textContent))
    .toEqual(approvedExpenses.map((expense) => expense.title));
});
