-- Migration script to change category from text to category_id foreign key
-- This script migrates existing data and updates the schema

-- Step 1: Add new category_id column (nullable initially)
ALTER TABLE public.transactions 
ADD COLUMN IF NOT EXISTS category_id bigint;

-- Step 2: Migrate existing category text to category_id
-- This matches category names to their IDs in the categories table
UPDATE public.transactions t
SET category_id = c.id
FROM public.categories c
WHERE t.category = c.name
  AND t.type = c.type;

-- Step 3: For any transactions that couldn't be matched, create default categories
-- This handles edge cases where category names don't exist in categories table
INSERT INTO public.categories (name, type, color)
SELECT DISTINCT t.category, t.type, '#3b82f6'
FROM public.transactions t
WHERE t.category_id IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.categories c 
    WHERE c.name = t.category AND c.type = t.type
  )
ON CONFLICT (name) DO NOTHING;

-- Step 4: Update remaining unmatched transactions with newly created categories
UPDATE public.transactions t
SET category_id = c.id
FROM public.categories c
WHERE t.category_id IS NULL
  AND t.category = c.name
  AND t.type = c.type;

-- Step 5: Make category_id NOT NULL (after all data is migrated)
ALTER TABLE public.transactions 
ALTER COLUMN category_id SET NOT NULL;

-- Step 6: Add foreign key constraint
ALTER TABLE public.transactions
ADD CONSTRAINT transactions_category_id_fkey 
FOREIGN KEY (category_id) 
REFERENCES public.categories(id) 
ON DELETE RESTRICT;

-- Step 7: Drop the old category text column
ALTER TABLE public.transactions 
DROP COLUMN IF EXISTS category;

-- Step 8: Add index on category_id for better query performance
CREATE INDEX IF NOT EXISTS idx_transactions_category_id 
ON public.transactions(category_id);

-- Step 9: Drop old category index if it exists
DROP INDEX IF EXISTS idx_transactions_category;

