export type PaymentMethod = 'Cash' | 'GPay';

export interface SaleItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Sale {
  id: string;
  type: 'sale';
  customerName: string;
  items: SaleItem[];
  paymentMethod: PaymentMethod;
  total: number;
  timestamp: string;
}

export interface Expense {
  id: string;
  type: 'expense';
  expenseName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  timestamp: string;
}

export type Transaction = Sale | Expense;
