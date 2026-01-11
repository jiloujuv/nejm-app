-- Fix for student_subjects_registration_type_check constraint violation
-- This occurs when registering TRAINING_COURSE students if the constraint only allowed SUPPORT_LESSONS and CONVERSATION

-- 1. Identify and Drop the existing constraint if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'student_subjects_registration_type_check') THEN
        ALTER TABLE student_subjects DROP CONSTRAINT student_subjects_registration_type_check;
    END IF;
END $$;

-- 2. Add the corrected constraint with all valid registration types
ALTER TABLE student_subjects 
ADD CONSTRAINT student_subjects_registration_type_check 
CHECK (registration_type IN ('SUPPORT_LESSONS', 'CONVERSATION', 'TRAINING_COURSE'));

-- Also check schedules table for similar constraint
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'schedules_registration_type_check') THEN
        ALTER TABLE schedules DROP CONSTRAINT schedules_registration_type_check;
    END IF;
END $$;

ALTER TABLE schedules 
ADD CONSTRAINT schedules_registration_type_check 
CHECK (registration_type IN ('SUPPORT_LESSONS', 'CONVERSATION', 'TRAINING_COURSE'));
