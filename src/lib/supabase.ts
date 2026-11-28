import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type TransactionType = 'credit' | 'cash';

export interface LedgerItem {
  name: string;
  amount: number;
}

export interface Transaction {
  id: string;
  customer_name: string;
  type: TransactionType;
  total_amount: number;
  items: LedgerItem[];
  raw_text: string | null;
  language: string;
  created_at: string;
}
