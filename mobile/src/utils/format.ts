import type { Timestamp } from 'firebase/firestore';

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatDateTime(ts?: Timestamp): string {
  if (!ts) return 'Just now';
  try {
    return ts.toDate().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function generateOrderNumber(): string {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `CLF-${datePart}-${randomPart}`;
}

export function getDiscountPercent(customerPrice: number, dealerPrice: number): number {
  if (customerPrice <= 0) return 0;
  return Math.round(((customerPrice - dealerPrice) / customerPrice) * 100);
}
