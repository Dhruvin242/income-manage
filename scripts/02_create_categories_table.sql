-- Create categories table for custom user categories
CREATE TABLE categories (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  color TEXT DEFAULT '#3b82f6',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX idx_categories_type ON categories(type);

-- Enable RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Allow all access for personal tracker
CREATE POLICY "Personal access" ON categories
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Insert default categories
INSERT INTO categories (name, type, color) VALUES
-- Income categories
('Salary', 'income', '#10b981'),
('Freelance', 'income', '#059669'),
('Investment', 'income', '#047857'),
('Bonus', 'income', '#065f46'),
('Other Income', 'income', '#064e3b'),
-- Expense categories
('Food', 'expense', '#f87171'),
('Transport', 'expense', '#fb7185'),
('Entertainment', 'expense', '#f43f5e'),
('Utilities', 'expense', '#e11d48'),
('Shopping', 'expense', '#be123c'),
('Healthcare', 'expense', '#9f1239'),
('Education', 'expense', '#7c2d12'),
('Other', 'expense', '#92400e');
