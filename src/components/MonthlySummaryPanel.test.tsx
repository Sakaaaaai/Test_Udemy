import { http, HttpResponse } from 'msw';
import { afterEach, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { worker } from '../mocks/browser';
import MonthlySummaryPanel from './MonthlySummaryPanel';

const monthlyReportUrl = '*/api/reports/monthly';

afterEach(() => {
  vi.useRealTimers();
});

it('予算の80%未満なら正常と表示し、締め日までの日数とカテゴリ別の金額が分かる', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 20, 23, 30));
  localStorage.removeItem('expense_user_role');
  worker.use(http.get(monthlyReportUrl, () => HttpResponse.json({
    month: '2026-12',
    budget: 100_000,
    spent: 75_000,
    byCategory: { travel: 30_000, entertainment: 20_000, supplies: 15_000, other: 10_000 },
  })));

  const screen = await render(<MonthlySummaryPanel />);
  const panel = screen.getByRole('region', { name: '月次経費レポート' });

  await expect.element(panel.getByText('予算の利用状況は正常です。')).toBeVisible();
  await expect.element(panel.getByText('2026年12月')).toBeVisible();
  await expect.element(panel.getByText('75%')).toBeVisible();
  await expect.element(panel.getByText('¥75,000')).toBeVisible();
  await expect.element(panel.getByText('¥100,000')).toBeVisible();
  await expect.element(panel.getByText('締め日まであと5日です。')).toBeVisible();
  const travel = panel.getByRole('listitem').filter({ hasText: '交通費' });
  await expect.element(travel.getByText('¥30,000')).toBeVisible();
  await expect.element(panel.getByRole('status')).not.toBeInTheDocument();
  await expect.element(panel.getByRole('alert')).not.toBeInTheDocument();
  await expect.element(panel.getByRole('button', { name: '承認待ちを確認' })).not.toBeInTheDocument();
});

it('予算の80%で注意になり、25日は締め日当日と表示する', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 25, 23, 30));
  localStorage.setItem('expense_user_role', 'member');
  worker.use(http.get(monthlyReportUrl, () => HttpResponse.json({
    month: '2026-12',
    budget: 100_000,
    spent: 80_000,
    byCategory: { travel: 35_000, entertainment: 20_000, supplies: 15_000, other: 10_000 },
  })));

  const screen = await render(<MonthlySummaryPanel />);
  const panel = screen.getByRole('region', { name: '月次経費レポート' });

  await expect.element(panel.getByRole('status')).toHaveTextContent('注意：支出が予算の80%以上に達しています。');
  await expect.element(panel.getByText('80%')).toBeVisible();
  await expect.element(panel.getByText('本日が締め日です。')).toBeVisible();
  await expect.element(panel.getByRole('button', { name: '承認待ちを確認' })).not.toBeInTheDocument();
});

it('予算の100%ちょうどなら注意を表示する', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 24, 9));
  localStorage.setItem('expense_user_role', 'member');
  worker.use(http.get(monthlyReportUrl, () => HttpResponse.json({
    month: '2026-12',
    budget: 100_000,
    spent: 100_000,
    byCategory: { travel: 40_000, entertainment: 30_000, supplies: 20_000, other: 10_000 },
  })));

  const screen = await render(<MonthlySummaryPanel />);
  const panel = screen.getByRole('region', { name: '月次経費レポート' });

  await expect.element(panel.getByRole('status')).toHaveTextContent('注意：支出が予算の80%以上に達しています。');
  await expect.element(panel.getByText('100%')).toBeVisible();
  await expect.element(panel.getByRole('alert')).not.toBeInTheDocument();
});

it('予算の100%を超えると超過額を警告し、締め日を過ぎた日数が分かる', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 27, 9));
  localStorage.setItem('expense_user_role', 'member');
  worker.use(http.get(monthlyReportUrl, () => HttpResponse.json({
    month: '2026-12',
    budget: 100_000,
    spent: 105_000,
    byCategory: { travel: 45_000, entertainment: 30_000, supplies: 20_000, other: 10_000 },
  })));

  const screen = await render(<MonthlySummaryPanel />);
  const panel = screen.getByRole('region', { name: '月次経費レポート' });

  await expect.element(panel.getByRole('alert')).toHaveTextContent('超過：支出が予算を¥5,000超えています。');
  await expect.element(panel.getByText('105%')).toBeVisible();
  await expect.element(panel.getByText('締め日を2日過ぎています。')).toBeVisible();
});

it('管理者が承認待ちを確認するとパネル内に案内が表示される', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 24, 9));
  localStorage.setItem('expense_user_role', 'admin');
  worker.use(http.get(monthlyReportUrl, () => HttpResponse.json({
    month: '2026-12',
    budget: 100_000,
    spent: 75_000,
    byCategory: { travel: 30_000, entertainment: 20_000, supplies: 15_000, other: 10_000 },
  })));

  const screen = await render(<MonthlySummaryPanel />);
  const panel = screen.getByRole('region', { name: '月次経費レポート' });
  const button = panel.getByRole('button', { name: '承認待ちを確認' });
  const guide = panel.getByText('承認待ちの申請は、経費一覧の「ステータス」で「承認待ち」を選ぶと確認できます。');

  await expect.element(button).toBeVisible();
  await expect.element(guide).not.toBeInTheDocument();
  await button.click();

  await expect.element(guide).toBeVisible();
});

it('読み込み中の表示を経て取得に失敗しても、再試行でレポートが表示される', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 24, 9));
  localStorage.setItem('expense_user_role', 'member');

  let finishRequest: () => void = () => {};
  const waiting = new Promise<void>((resolve) => {
    finishRequest = resolve;
  });
  worker.use(http.get(monthlyReportUrl, async () => {
    await waiting;
    return HttpResponse.json({}, { status: 500 });
  }, { once: true }));

  const screen = await render(<MonthlySummaryPanel />);
  const panel = screen.getByRole('region', { name: '月次経費レポート' });

  try {
    await expect.element(panel.getByRole('status')).toHaveTextContent('月次経費レポートを読み込み中…');
  } finally {
    finishRequest();
  }
  await expect.element(panel.getByRole('alert')).toHaveTextContent('月次経費レポートを取得できませんでした。');

  worker.use(http.get(monthlyReportUrl, () => HttpResponse.json({
    month: '2026-12',
    budget: 100_000,
    spent: 75_000,
    byCategory: { travel: 30_000, entertainment: 20_000, supplies: 15_000, other: 10_000 },
  })));
  await panel.getByRole('button', { name: '再試行' }).click();

  await expect.element(panel.getByText('予算の利用状況は正常です。')).toBeVisible();
  await expect.element(panel.getByRole('alert')).not.toBeInTheDocument();
});
