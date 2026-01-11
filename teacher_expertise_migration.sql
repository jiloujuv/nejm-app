-- Migration: Add training course expertise to teachers
ALTER TABLE teachers 
ADD COLUMN IF NOT EXISTS expertise_training_courses TEXT[] DEFAULT '{}';
