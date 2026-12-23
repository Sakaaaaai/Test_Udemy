import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../mocks/server';
import ExpenseListPage from './ExpenseListPage';

const pendingTitle = '新幹線代（東京-大阪）';

function renderExpenseList() {
  const user = userEvent.setup();
  render(<ExpenseListPage />);

  async function openDrawer(title = pendingTitle) {
    const detailsButton = await screen.findByRole('button', { name: `${title}の詳細` });
    await user.click(detailsButton);
    return within(screen.getByRole('dialog', { name: '経費申請の詳細' }));
  }

  return { user, openDrawer };
}

it('一覧から開いたドロワーに申請の詳細が表示される', async () => {
  const { openDrawer } = renderExpenseList();
  const drawer = await openDrawer();

  expect(drawer.getByText(pendingTitle)).toBeVisible();
  expect(drawer.getByText('高瀬 美緒')).toBeVisible();
  expect(drawer.getByText('¥29,700')).toBeVisible();
  expect(drawer.getByText('大阪支社での導入打ち合わせ。往復分。')).toBeVisible();
});

it('承認するとトーストが表示され、一覧のステータスが承認済みになる', async () => {
  const { user, openDrawer } = renderExpenseList();
  const drawer = await openDrawer();

  await user.click(drawer.getByRole('button', { name: '承認する' }));

  expect(await screen.findByText('承認しました')).toBeVisible();
  const row = screen.getByRole('row', { name: /新幹線代/ });
  expect(await within(row).findByRole('cell', { name: '承認済み' })).toBeVisible();
});

it('差し戻すとトーストが表示され、一覧のステータスが差し戻しになる', async () => {
  const { user, openDrawer } = renderExpenseList();
  const drawer = await openDrawer();

  await user.click(drawer.getByRole('button', { name: '差し戻す' }));

  expect(await screen.findByText('差し戻しました')).toBeVisible();
  const row = screen.getByRole('row', { name: /新幹線代/ });
  expect(await within(row).findByRole('cell', { name: '差し戻し' })).toBeVisible();
});

it('承認APIが500を返すとドロワー内にエラーが表示される', async () => {
  server.use(http.patch('*/api/expenses/exp-001/approve', () => HttpResponse.json({}, { status: 500 })));
  const { user, openDrawer } = renderExpenseList();
  const drawer = await openDrawer();

  await user.click(drawer.getByRole('button', { name: '承認する' }));

  expect(await drawer.findByRole('alert')).toHaveTextContent('経費を承認できませんでした。');
});

it('承認待ち以外の申請には承認ボタンが表示されない', async () => {
  const { user, openDrawer } = renderExpenseList();

  for (const title of ['検証用モニター購入', '勉強会のお弁当代', '展示会のタクシー代']) {
    const drawer = await openDrawer(title);

    expect(drawer.queryByRole('button', { name: '承認する' })).not.toBeInTheDocument();
    await user.click(drawer.getByRole('button', { name: '閉じる' }));
  }
});
