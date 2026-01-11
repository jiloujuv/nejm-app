-- Run this code in your Supabase SQL Editor to add the new columns
ALTER TABLE available_courses 
ADD COLUMN IF NOT EXISTS duration_type TEXT,
ADD COLUMN IF NOT EXISTS duration_days INTEGER,
ADD COLUMN IF NOT EXISTS duration_months INTEGER,
ADD COLUMN IF NOT EXISTS sessions_per_week INTEGER;

-- Ensure RLS is enabled
ALTER TABLE available_courses ENABLE ROW LEVEL SECURITY;

-- Drop policy if it already exists to avoid error
DROP POLICY IF EXISTS "Public available_courses" ON available_courses;

-- Create policy
CREATE POLICY "Public available_courses" ON available_courses FOR ALL TO anon USING (true) WITH CHECK (true);
