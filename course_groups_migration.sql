-- Migration: Create course_groups table
CREATE TABLE IF NOT EXISTS course_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID REFERENCES available_courses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    day TEXT,
    start_time TEXT,
    end_time TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies
ALTER TABLE course_groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public course_groups" ON course_groups;
CREATE POLICY "Public course_groups" ON course_groups FOR ALL TO anon USING (true) WITH CHECK (true);
