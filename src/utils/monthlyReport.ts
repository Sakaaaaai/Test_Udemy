export const closingDay = 25;

export function getDeadlineStatus(now: Date): { status: 'upcoming' | 'today' | 'past'; days: number } {
  const days = closingDay - now.getDate();
  if (days === 0) return { status: 'today', days: 0 };
  if (days < 0) return { status: 'past', days: -days };
  return { status: 'upcoming', days };
}

export function getBudgetStatus(spent: number, budget: number): { percent: number; status: 'normal' | 'warning' | 'over' } {
  const percentWithoutBudget = spent > 0 ? Infinity : 0;
  const percent = budget > 0 ? (spent / budget) * 100 : percentWithoutBudget;
  if (percent > 100) return { percent, status: 'over' };
  if (percent >= 80) return { percent, status: 'warning' };
  return { percent, status: 'normal' };
}
