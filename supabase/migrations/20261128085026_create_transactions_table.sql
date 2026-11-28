/*
# Create transactions table for Kothabarta ledger

1. New Tables
- `transactions`
  - id (uuid, primary key)
  - customer_name (text, not null) - the customer the entry is for
  - type (text, not null) - 'credit' or 'cash'
  - total_amount (integer, not null) - total in rupees
  - items (jsonb, not null) - array of {name, amount}
  - raw_text (text) - the original spoken sentence
  - language (text) - the language code used (bn-IN, hi-IN, en-IN)
  - created_at (timestamptz, default now())

2. Security
- Enable RLS on `transactions`.
- Grant CRUD to `anon` + `authenticated` (single-tenant prototype, no sign-in).
- Allow anon + authenticated full CRUD because the data is intentionally shared/public.
*/

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  type text NOT NULL CHECK (type IN ('credit', 'cash')),
  total_amount integer NOT NULL CHECK (total_amount >= 0),
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  raw_text text,
  language text DEFAULT 'en-IN',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_transactions" ON transactions;
CREATE POLICY "anon_select_transactions"
ON transactions FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_transactions" ON transactions;
CREATE POLICY "anon_insert_transactions"
ON transactions FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_transactions" ON transactions;
CREATE POLICY "anon_update_transactions"
ON transactions FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_transactions" ON transactions;
CREATE POLICY "anon_delete_transactions"
ON transactions FOR DELETE
TO anon, authenticated USING (true);
