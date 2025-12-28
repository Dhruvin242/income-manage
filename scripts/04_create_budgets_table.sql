-- Create budgets table for monthly budget tracking per category
CREATE TABLE budgets (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  category_id BIGINT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  year INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(category_id, month, year)
);

-- Create indexes for faster queries
CREATE INDEX idx_budgets_category_id ON budgets(category_id);
CREATE INDEX idx_budgets_month_year ON budgets(month, year);
CREATE INDEX idx_budgets_year ON budgets(year);

-- Add foreign key constraint
ALTER TABLE budgets
ADD CONSTRAINT budgets_category_id_fkey 
FOREIGN KEY (category_id) 
REFERENCES categories(id) 
ON DELETE CASCADE;

-- Enable RLS
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

-- Allow all access for personal tracker
CREATE POLICY "Personal access" ON budgets
  FOR ALL
  USING (true)
  WITH CHECK (true);

