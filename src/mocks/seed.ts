import type { Expense } from '../types/expense';

export const seedExpenses: Expense[] = [
  {
    id: 'exp-001', title: '新幹線代（東京-大阪）', applicantName: '高瀬 美緒',
    category: 'travel', amountExclTax: 27_000, taxRate: 0.1, status: 'pending',
    appliedAt: '2026-12-20', memo: '大阪支社での導入打ち合わせ。往復分。',
  },
  {
    id: 'exp-002', title: 'クライアント会食費', applicantName: '唐沢 直人',
    category: 'entertainment', amountExclTax: 18_400, taxRate: 0.1, status: 'pending',
    appliedAt: '2026-12-18', memo: '取引先との年末の振り返り。4名分。',
  },
  {
    id: 'exp-003', title: '検証用モニター購入', applicantName: '鳴海 由佳',
    category: 'supplies', amountExclTax: 31_800, taxRate: 0.1, status: 'approved',
    appliedAt: '2026-12-17', memo: '開発環境の表示確認用。',
  },
  {
    id: 'exp-004', title: '勉強会のお弁当代', applicantName: '真壁 陽介',
    category: 'other', amountExclTax: 6_250, taxRate: 0.08, status: 'draft',
    appliedAt: '2026-12-15', memo: '社内勉強会の参加者5名分。',
  },
  {
    id: 'exp-005', title: '展示会のタクシー代', applicantName: '雨宮 沙季',
    category: 'travel', amountExclTax: 3_600, taxRate: 0.1, status: 'rejected',
    appliedAt: '2026-12-14', memo: '搬入用の荷物を会場まで運搬。',
  },
  {
    id: 'exp-006', title: '訪問先への手土産', applicantName: '唐沢 直人',
    category: 'entertainment', amountExclTax: 2_750, taxRate: 0.08, status: 'approved',
    appliedAt: '2026-12-11', memo: '先方への年末の挨拶用。',
  },
  {
    id: 'exp-007', title: '会議室の延長ケーブル', applicantName: '真壁 陽介',
    category: 'supplies', amountExclTax: 1_980, taxRate: 0.1, status: 'draft',
    appliedAt: '2026-12-09',
  },
  {
    id: 'exp-008', title: '来客用のミネラルウォーター', applicantName: '雨宮 沙季',
    category: 'other', amountExclTax: 1_440, taxRate: 0.08, status: 'pending',
    appliedAt: '2026-12-07', memo: '商談とワークショップの参加者用。',
  },
  {
    id: 'exp-009', title: '取材先への電車代', applicantName: '高瀬 美緒',
    category: 'travel', amountExclTax: 1_120, taxRate: 0.1, status: 'approved',
    appliedAt: '2026-12-03',
  },
  {
    id: 'exp-010', title: 'イベント登壇者への差し入れ', applicantName: '鳴海 由佳',
    category: 'entertainment', amountExclTax: 3_250, taxRate: 0.08, status: 'rejected',
    appliedAt: '2026-12-01', memo: '登壇者の控室に置く個包装のお菓子。',
  },
];
