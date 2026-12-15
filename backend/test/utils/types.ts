export interface ExpenseItem {
  id: number;
  amount: number;
  category: string;
  date: string;
  description: string | null;
  car: { slug: string; name: string };
}

export interface ExpenseList {
  items: ExpenseItem[];
  total: number;
  page: number;
  limit: number;
  totalAmount: number;
}

export interface ErrorBody {
  statusCode: number;
  message: string;
  error: string;
}

/** Сума в копійках, щоб порівнювати без похибок float. */
export function sumCents(items: { amount: number }[]): number {
  return items.reduce((sum, item) => sum + Math.round(item.amount * 100), 0);
}
