export type SupportedCurrency = "PHP" | "USD" | "CAD" | "EUR" | "AUD";
export const CURRENCIES: SupportedCurrency[] = ["PHP", "USD", "CAD", "EUR", "AUD"];

export interface LineItem {
  id?: string;
  item_id: string;
  name: string;
  sku: string;
  quantity: number;
  price: number;
  total: number;
  unit?: string; // Added unit field
}

export interface Invoice {
  id: string;
  invoice_number: string;
  client_id: string | null;
  client: string;
  amount: number;
  date: string;
  due_date: string;
  status: "paid" | "pending" | "overdue";
  archived: boolean;
  tax_status?: "inclusive" | "exclusive" | "none";
  tax_amount?: number;
  currency: SupportedCurrency;
  payment_exchange_rate?: number | null;
  items?: LineItem[]; 
}

export interface DeliveryReceipt {
  id: string;
  dr_number: string;
  client_id: string | null;
  client: string;
  amount: number;
  date: string;
  status: "delivered" | "pending" | "cancelled" | "outgoing";
  archived: boolean;
  currency: SupportedCurrency;
  items?: LineItem[]; 
}

export interface AcknowledgementReceipt {
  id: string;
  created_at?: string;
  
  // Core fields
  ar_number: string;
  client_id: string;
  amount: number;
  date: string;
  payment_mode: "cash" | "check" | "bank_transfer" | "others" | string;
  // [!code ++] CHANGED: Updated 'cleared' to 'paid'
  status: "pending" | "paid" | "cancelled"; 
  currency: SupportedCurrency;
  archived?: boolean;
  
  // Extended fields
  manual_receipt_number?: string;
  dr_number?: string;
  business_type?: string;
  payment_terms?: string;
  payment_mode_details?: {
    check_number?: string;
    bank?: string;
    reference?: string;
    [key: string]: any;
  } | null;
  linked_invoices?: string;
  received_by_id?: string;
  receipt_type?: string;
  
  // Helper fields
  client?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  min_stock: number;
  price: number;
  category: string;
  archived: boolean;
  unit?: string; // Added unit field here too for consistency with your previous update
}

export interface Client {
  id: string;
  name: string;
  category: "Retailer" | "Reseller" | "Wholesaler" | "Consumer" | "Government";
  status: "active" | "inactive" | "suspended";
  tin?: string;
  start_date: string;
  last_order_date: string | null;
  purchase_count: number;
  total_spent: number;
  email: string;
  phone: string;
  address: string;
  archived: boolean;
}

export type SortConfig<T> = {
  key: keyof T;
  direction: "asc" | "desc";
};