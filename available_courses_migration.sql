-- Migration: Create available_courses table
CREATE TABLE IF NOT EXISTS available_courses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    type TEXT NOT NULL, -- 'SUPPORT_LESSONS' | 'CONVERSATION' | 'TRAINING_COURSE'
    description TEXT,
    default_price NUMERIC DEFAULT 0,
    duration_type TEXT, -- 'INTENSIVE' | 'LONG'
    duration_days INTEGER,
    duration_months INTEGER,
    sessions_per_week INTEGER,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies
ALTER TABLE available_courses ENABLE ROW LEVEL SECURITY;

-- Drop policy if it already exists to avoid error
DROP POLICY IF EXISTS "Public available_courses" ON available_courses;

-- Create policy
CREATE POLICY "Public available_courses" ON available_courses FOR ALL TO anon USING (true) WITH CHECK (true);

-- Seed some initial data if needed (optional)
-- INSERT INTO available_courses (name, type) VALUES ('خياطة', 'TRAINING_COURSE'), ('حلاقة', 'TRAINING_COURSE');
