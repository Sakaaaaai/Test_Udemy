# ExpenseMini

Udemy 講座「AI時代のフロントエンドテスト設計」の教材リポジトリです。
ミニ経費申請アプリに届いた 6 本の「ダメな PR」をレビューし、テストを**削る・統合する・設計を直す・運用に乗せる**判断を練習します。

## はじめかた

Node.js 24.15 以上が必要です。

```bash
git clone https://github.com/Sakaaaaai/Test_Udemy.git expense-mini
cd expense-mini
npm install -g pnpm   # 未導入の場合
pnpm install
pnpm dev              # http://localhost:5173
```

資料のコマンドは pnpm で書いています。`npm install` と `npm run dev` でも動きますが、テストに引数を渡すときは `npm test -- --sequence.shuffle` のように `--` が必要です。
API は MSW（Mock Service Worker）が返すので、サーバーは不要です（`pnpm dev` のときだけ動きます。`pnpm preview` では一覧を取得できません）。再読み込みするとデータは初期状態に戻ります。

## ブランチの使い方

`pr/*` がレビュー対象（Before）、`solution/*` が解答例（After）です。ブランチを切り替えたら `pnpm install` を実行してください。

```bash
git switch pr/01-mock-hell
git diff origin/main...origin/pr/01-mock-hell                     # PR の差分を読む
git diff origin/pr/01-mock-hell origin/solution/01-behavior-test  # 解答例との差分を読む
```

`solution/02-browser-mode` 以降は、テストを実ブラウザで動かします。初めて切り替えたときに一度だけ、`pnpm install` のあとで Chromium を入れてください。

```bash
pnpm exec playwright install chromium   # Linux では --with-deps を付ける
```

| Section | テーマ | Before | After |
| --- | --- | --- | --- |
| 1 | 導入とアプリの確認 | `main` | — |
| 2 | モック＆実装詳細地獄を振る舞いテストへ | `pr/01-mock-hell` | `solution/01-behavior-test` |
| 3 | jsdom の嘘を実ブラウザで暴く | `pr/02-jsdom-lie` | `solution/02-browser-mode` |
| 4 | 密結合コンポーネントの解体 | `pr/03-tight-coupling` | `solution/03-decoupled-design` |
| 5 | Flaky テストの撲滅 | `pr/04-flaky-test` | `solution/04-stable-test` |
| 6 | Node と Browser Mode の分離 | `pr/05-slow-suite` | `solution/05-tuned-projects` |
| 7 | GitHub Actions での実ブラウザ CI | `pr/06-ci-broken` | `solution/06-ci-ready` |
| 8 | AI 向けテスト規約と現場導入 | — | `solution/06-ci-ready` |

各ブランチの `docs/prs/pr-0X.md` に、PR 本文・問題点・レビューコメント例・Before/After をまとめています。
