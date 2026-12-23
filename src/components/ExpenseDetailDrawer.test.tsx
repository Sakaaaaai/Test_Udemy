import { http, HttpResponse } from 'msw';
import { afterEach, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { worker } from '../mocks/browser';
import { resetMockExpenses } from '../mocks/handlers';
import ExpenseListPage from './ExpenseListPage';

const pendingTitle = '新幹線代（東京-大阪）';

afterEach(() => {
  worker.resetHandlers();
  resetMockExpenses();
  localStorage.clear();
});

async function renderExpenseList() {
  const screen = await render(<ExpenseListPage />);

  async function openDrawer(title = pendingTitle) {
    await screen.getByRole('button', { name: `${title}の詳細` }).click();
    return screen.getByRole('dialog', { name: '経費申請の詳細' });
  }

  return { screen, openDrawer };
}

it('一覧から開いたドロワーに申請の詳細が表示される', async () => {
  const { openDrawer } = await renderExpenseList();
  const drawer = await openDrawer();

  await expect.element(drawer.getByText(pendingTitle)).toBeVisible();
  await expect.element(drawer.getByText('高瀬 美緒')).toBeVisible();
  await expect.element(drawer.getByText('¥29,700')).toBeVisible();
  await expect.element(drawer.getByText('大阪支社での導入打ち合わせ。往復分。')).toBeVisible();
});

it('承認するとトーストが表示され、一覧のステータスが承認済みになる', async () => {
  const { screen, openDrawer } = await renderExpenseList();
  const drawer = await openDrawer();

  await drawer.getByRole('button', { name: '承認する' }).click();

  await expect.element(screen.getByText('承認しました')).toBeVisible();
  const row = screen.getByRole('row', { name: /新幹線代/ });
  await expect.element(row.getByRole('cell', { name: '承認済み' })).toBeVisible();
});

it('差し戻すとトーストが表示され、一覧のステータスが差し戻しになる', async () => {
  const { screen, openDrawer } = await renderExpenseList();
  const drawer = await openDrawer();

  await drawer.getByRole('button', { name: '差し戻す' }).click();

  await expect.element(screen.getByText('差し戻しました')).toBeVisible();
  const row = screen.getByRole('row', { name: /新幹線代/ });
  await expect.element(row.getByRole('cell', { name: '差し戻し' })).toBeVisible();
});

it('承認APIが500を返すとドロワー内にエラーが表示される', async () => {
  worker.use(http.patch('*/api/expenses/exp-001/approve', () => HttpResponse.json({}, { status: 500 })));
  const { openDrawer } = await renderExpenseList();
  const drawer = await openDrawer();

  await drawer.getByRole('button', { name: '承認する' }).click();

  await expect.element(drawer.getByRole('alert')).toHaveTextContent('経費を承認できませんでした。');
});

it('承認待ち以外の申請には承認ボタンが表示されない', async () => {
  const { openDrawer } = await renderExpenseList();

  for (const title of ['検証用モニター購入', '勉強会のお弁当代', '展示会のタクシー代']) {
    const drawer = await openDrawer(title);

    await expect.element(drawer).toBeVisible();
    await expect.element(drawer.getByRole('button', { name: '承認する' })).not.toBeInTheDocument();
    await drawer.getByRole('button', { name: '閉じる' }).click();
  }
});
