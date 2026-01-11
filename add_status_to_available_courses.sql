-- Migration: Add status column to available_courses
ALTER TABLE available_courses 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';

-- Add check constraint for allowed values
-- First rename or drop to be safe if we want to change it later
ALTER TABLE available_courses
DROP CONSTRAINT IF EXISTS check_course_status;

ALTER TABLE available_courses
ADD CONSTRAINT check_course_status 
CHECK (status IN ('ACTIVE', 'PROGRAMMED', 'INACTIVE'));

-- Update any existing records (optional, but good practice since we set a default)
UPDATE available_courses SET status = 'ACTIVE' WHERE status IS NULL;
