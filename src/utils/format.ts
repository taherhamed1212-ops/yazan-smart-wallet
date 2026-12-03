import { CURRENCIES } from '../constants';
import type { CurrencyCode, Transaction } from '../types';

export function formatAmount(amount: number, currency: CurrencyCode): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  const symbol = CURRENCIES[currency]?.symbol ?? currency;
  const sign = amount < 0 ? '-' : '';
  return `${sign}${formatted} ${symbol}`;
}

export function formatArabicDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function exportTransactionsToCSV(transactions: Transaction[], currency: CurrencyCode): void {
  const headers = ['التاريخ', 'النوع', 'الفئة', 'المبلغ', 'العملة', 'الملاحظة'];
  const rows = transactions.map((tx) => {
    const typeLabel = tx.type === 'income' ? 'دخل' : 'مصروف';
    const escapedNote = `"${(tx.note || '').replace(/"/g, '""')}"`;
    return [tx.date, typeLabel, tx.category, tx.amount.toString(), currency, escapedNote].join(',');
  });

  // UTF-8 BOM ensures Microsoft Excel opens Arabic characters cleanly
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `يَزَن-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
