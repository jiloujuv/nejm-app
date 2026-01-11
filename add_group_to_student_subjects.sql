-- Migration: Add group reference to student_subjects
ALTER TABLE student_subjects ADD COLUMN IF NOT EXISTS group_id UUID REFERENCES course_groups(id) ON DELETE SET NULL;
ALTER TABLE student_subjects ADD COLUMN IF NOT EXISTS group_name TEXT;
