import { describe, expect, it } from 'vitest';
import { validateExpenseInput } from './expenseMath';

const valid = { title: '電車代', applicantName: '田中', amountExclTax: '1200' };

it('正しい入力ならエラーはない', () => {
  expect(validateExpenseInput(valid)).toEqual({});
});

it('すべて空なら、3項目のエラーをまとめて返す', () => {
  const errors = validateExpenseInput({ title: '', applicantName: '', amountExclTax: '' });
  expect(Object.keys(errors)).toEqual(['title', 'applicantName', 'amountExclTax']);
});

describe('件名', () => {
  it.each([
    { name: '1文字', title: 'あ', error: undefined },
    { name: '50文字', title: 'あ'.repeat(50), error: undefined },
    { name: '51文字', title: 'あ'.repeat(51), error: '件名は50文字以内で入力してください。' },
    { name: '空欄', title: '', error: '件名を入力してください。' },
    { name: '空白だけ', title: ' 　', error: '件名を入力してください。' },
    { name: '前後の空白を除いて50文字', title: ` ${'あ'.repeat(50)} `, error: undefined },
  ])('$name', ({ title, error }) => {
    expect(validateExpenseInput({ ...valid, title }).title).toBe(error);
  });
});

describe('申請者名', () => {
  it.each(['', ' ', '　'])('「%s」は未入力として扱う', (applicantName) => {
    expect(validateExpenseInput({ ...valid, applicantName }).applicantName).toBe('申請者名を入力してください。');
  });
});

describe('税抜金額', () => {
  it.each(['1', '1000000', ' 1200 '])('「%s」は受け付ける', (amountExclTax) => {
    expect(validateExpenseInput({ ...valid, amountExclTax }).amountExclTax).toBeUndefined();
  });

  it.each(['', ' ', '0', '-1', '1000001', '1.5', '1,200', 'abc', 'Infinity', 'NaN'])('「%s」は受け付けない', (amountExclTax) => {
    expect(validateExpenseInput({ ...valid, amountExclTax }).amountExclTax)
      .toBe('税抜金額は1〜1,000,000円の整数で入力してください。');
  });
});
