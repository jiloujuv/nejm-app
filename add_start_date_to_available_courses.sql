-- Migration: Add start_date column to available_courses
ALTER TABLE available_courses 
ADD COLUMN IF NOT EXISTS start_date DATE;

-- Update existing programmed courses to avoid issues (if any)
-- This is optional but ensures data consistency
