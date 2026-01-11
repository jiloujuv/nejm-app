-- Migration: Add end_date column to available_courses
ALTER TABLE available_courses 
ADD COLUMN IF NOT EXISTS end_date DATE;
