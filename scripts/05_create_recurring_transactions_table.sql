-- Create recurring_transactions table for automatic transaction creation
CREATE TABLE recurring_transactions (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category_id BIGINT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  description TEXT,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  start_date DATE NOT NULL,
  end_date DATE,
  next_date DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for faster queries
CREATE INDEX idx_recurring_transactions_type ON recurring_transactions(type);
CREATE INDEX idx_recurring_transactions_category_id ON recurring_transactions(category_id);
CREATE INDEX idx_recurring_transactions_next_date ON recurring_transactions(next_date);
CREATE INDEX idx_recurring_transactions_is_active ON recurring_transactions(is_active);

-- Add foreign key constraint
ALTER TABLE recurring_transactions
ADD CONSTRAINT recurring_transactions_category_id_fkey 
FOREIGN KEY (category_id) 
REFERENCES categories(id) 
ON DELETE RESTRICT;

-- Enable RLS
ALTER TABLE recurring_transactions ENABLE ROW LEVEL SECURITY;

-- Allow all access for personal tracker
CREATE POLICY "Personal access" ON recurring_transactions
  FOR ALL
  USING (true)
  WITH CHECK (true);

