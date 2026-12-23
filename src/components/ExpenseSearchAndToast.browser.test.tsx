import { expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import ExpenseListPage from './ExpenseListPage';

const travelExpense = '新幹線代（東京-大阪）';

it('初期表示ではすべてのステータスの経費を表示する', async () => {
  const screen = await render(<ExpenseListPage />);

  await expect.element(screen.getByLabelText('ステータス')).toHaveValue('all');
  await expect.element(screen.getByRole('rowheader', { name: travelExpense })).toBeVisible();
  await expect.element(screen.getByRole('rowheader', { name: '検証用モニター購入' })).toBeVisible();
});

it('キーワード検索で該当する経費だけが表示される', async () => {
  vi.useFakeTimers();
  const screen = await render(<ExpenseListPage />);
  await expect.element(screen.getByRole('rowheader', { name: travelExpense })).toBeVisible();

  await screen.getByRole('searchbox', { name: 'キーワード検索' }).fill('電車');
  await vi.advanceTimersByTimeAsync(300);

  const rowHeaders = screen.getByRole('rowheader');
  await expect.poll(() => rowHeaders.elements().map((row) => row.textContent)).toEqual(['取材先への電車代']);
});

it('承認のトーストはしばらく表示され、自動で消える', async () => {
  vi.useFakeTimers();
  const screen = await render(<ExpenseListPage />);
  await screen.getByRole('button', { name: '来客用のミネラルウォーターの詳細' }).click();
  await screen.getByRole('button', { name: '承認する' }).click();
  const toast = screen.getByText('承認しました');
  await expect.element(toast).toBeVisible();

  // click の間も偽の時計は進むので、消える3秒後の直前は狙わない
  await vi.advanceTimersByTimeAsync(2500);
  // 時計を進めた直後は、React の再描画がまだのことがある。済ませてから確かめる
  await screen.rerender(<ExpenseListPage />);
  await expect.element(toast).toBeVisible();

  await vi.advanceTimersByTimeAsync(1300);
  await expect.element(toast).not.toBeInTheDocument();
});

it('検索に該当する経費がなければ空のメッセージを表示する', async () => {
  vi.useFakeTimers();
  const screen = await render(<ExpenseListPage />);
  await expect.element(screen.getByRole('table')).toBeVisible();

  await screen.getByRole('searchbox', { name: 'キーワード検索' }).fill('航空券');
  await vi.advanceTimersByTimeAsync(300);

  await expect.element(screen.getByText('該当する経費はありません')).toBeVisible();
  await expect.element(screen.getByRole('table')).not.toBeInTheDocument();
});

it('選んだステータスで絞り込まれ、開き直しても残る', async () => {
  const approvedExpenses = ['検証用モニター購入', '訪問先への手土産', '取材先への電車代'];
  const screen = await render(<ExpenseListPage />);
  const rowHeaders = screen.getByRole('rowheader');
  const titles = () => rowHeaders.elements().map((row) => row.textContent);

  await screen.getByLabelText('ステータス').selectOptions('承認済み');
  await expect.poll(titles).toEqual(approvedExpenses);

  await screen.unmount();
  await render(<ExpenseListPage />);
  await expect.element(screen.getByLabelText('ステータス')).toHaveValue('approved');
  await expect.poll(titles).toEqual(approvedExpenses);
});
