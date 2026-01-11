-- Migration: Add advanced payout methods to teachers
ALTER TABLE teachers 
ADD COLUMN IF NOT EXISTS payout_method TEXT DEFAULT 'PERCENTAGE',
ADD COLUMN IF NOT EXISTS payout_value NUMERIC DEFAULT 50;

-- Update existing records to use default_percentage as payout_value if method is PERCENTAGE
UPDATE teachers SET payout_value = default_percentage WHERE payout_method = 'PERCENTAGE';
