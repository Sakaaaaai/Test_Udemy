import { useEffect, useState } from 'react';
import { fetchMonthlyReport } from '../api/expenses';
import type { MonthlyReport } from '../types/expense';

export function useMonthlyReport() {
  const [report, setReport] = useState<MonthlyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setLoading(true);
    setError('');

    fetchMonthlyReport(signal)
      .then((data) => {
        if (!signal.aborted) setReport(data);
      })
      .catch((cause: Error) => {
        if (!signal.aborted) setError(cause.message);
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  function retry() {
    setRetryCount((count) => count + 1);
  }

  return { report, loading, error, retry };
}
