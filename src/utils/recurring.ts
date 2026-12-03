import type { RecurringExpense, Transaction } from '../types';

export function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function getNextMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return monthNumber === 12
    ? `${year + 1}-01`
    : `${year}-${String(monthNumber + 1).padStart(2, '0')}`;
}

export function synchronizeRecurringExpenses(
  transactions: Transaction[],
  recurringExpenses: RecurringExpense[],
  now: Date = new Date()
): { transactions: Transaction[]; recurringExpenses: RecurringExpense[]; changed: boolean } {
  const currentMonth = getMonthKey(now);
  const transactionIds = new Set(transactions.map((transaction) => transaction.id));
  const nextTransactions = [...transactions];
  let changed = false;

  const nextRecurringExpenses = recurringExpenses.map((recurringExpense) => {
    let lastGeneratedMonth = recurringExpense.lastGeneratedMonth;

    while (lastGeneratedMonth < currentMonth) {
      const month = getNextMonth(lastGeneratedMonth);
      if (month > currentMonth) break;

      const id = `recurring-${recurringExpense.id}-${month}`;
      if (!transactionIds.has(id)) {
        nextTransactions.push({
          id,
          type: 'expense',
          amount: recurringExpense.amount,
          category: recurringExpense.category,
          note: recurringExpense.note,
          date: `${month}-01`,
          createdAt: now.getTime(),
        });
        transactionIds.add(id);
      }

      lastGeneratedMonth = month;
      changed = true;
    }

    return lastGeneratedMonth === recurringExpense.lastGeneratedMonth
      ? recurringExpense
      : { ...recurringExpense, lastGeneratedMonth };
  });

  if (!changed) {
    return { transactions, recurringExpenses, changed: false };
  }

  nextTransactions.sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
  );
  return {
    transactions: nextTransactions,
    recurringExpenses: nextRecurringExpenses,
    changed: true,
  };
}
