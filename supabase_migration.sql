-- ==========================================
-- NAJM APP PRODUCTION REFACTOR (V5)
-- CONSOLIDATED MIGRATION & LOGIC
-- ==========================================

-- 1. [CLEANUP] Remove previous logic to avoid conflicts
DROP TRIGGER IF EXISTS trg_attendance_accounting ON attendance;
DROP TRIGGER IF EXISTS trg_attendance_accounting_v5 ON attendance;
DROP FUNCTION IF EXISTS fn_attendance_accounting;
DROP FUNCTION IF EXISTS delete_student_cascade;
DROP FUNCTION IF EXISTS confirm_payment_v4;

-- 2. [SCHEMA] Ensure Standardized Columns
-- Students
ALTER TABLE students ADD COLUMN IF NOT EXISTS full_name TEXT;
-- student_subjects
ALTER TABLE student_subjects ADD COLUMN IF NOT EXISTS monthly_sessions_limit INT DEFAULT 8;
ALTER TABLE student_subjects ADD COLUMN IF NOT EXISTS monthly_sessions_used INT DEFAULT 0;
ALTER TABLE student_subjects ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'PAID';
-- attendance
ALTER TABLE attendance DROP COLUMN IF EXISTS student_id; -- Now linked via student_subject_id
ALTER TABLE attendance ADD COLUMN IF NOT EXISTS student_subject_id UUID REFERENCES student_subjects(id) ON DELETE CASCADE;
-- cash_transactions
ALTER TABLE cash_transactions ADD COLUMN IF NOT EXISTS teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL;
ALTER TABLE cash_transactions ADD COLUMN IF NOT EXISTS is_advance BOOLEAN DEFAULT FALSE;
ALTER TABLE cash_transactions ADD COLUMN IF NOT EXISTS recorded_by_id UUID REFERENCES staff(id) ON DELETE SET NULL;

-- 3. [CONSTRAINTS] Standardized Upsert logic
ALTER TABLE attendance DROP CONSTRAINT IF EXISTS unique_attendance_v5;
ALTER TABLE attendance ADD CONSTRAINT unique_attendance_v5 UNIQUE (student_subject_id, attendance_date);

-- 4. [LOGIC] Universal Attendance Accounting (Trigger v5)
CREATE OR REPLACE FUNCTION fn_attendance_accounting_v5()
RETURNS TRIGGER AS $$
DECLARE
    v_limit INT;
    v_used INT;
BEGIN
    -- [A] ON INSERT: Increment and check debt
    IF (TG_OP = 'INSERT') THEN
        UPDATE student_subjects 
        SET monthly_sessions_used = monthly_sessions_used + 1 
        WHERE id = NEW.student_subject_id
        RETURNING monthly_sessions_limit, monthly_sessions_used INTO v_limit, v_used;

        -- Automatic Debt Generation
        IF v_used >= v_limit THEN
            UPDATE student_subjects SET payment_status = 'UNPAID' WHERE id = NEW.student_subject_id;
        END IF;
    
    -- [B] ON DELETE: Refund session
    ELSIF (TG_OP = 'DELETE') THEN
        UPDATE student_subjects 
        SET monthly_sessions_used = GREATEST(0, monthly_sessions_used - 1) 
        WHERE id = OLD.student_subject_id;
    END IF;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_attendance_accounting_v5
AFTER INSERT OR DELETE ON attendance
FOR EACH ROW EXECUTE FUNCTION fn_attendance_accounting_v5();

-- 5. [TRANSACTION] Payment Confirmation RPC (v5)
CREATE OR REPLACE FUNCTION confirm_payment(
    p_student_subject_id uuid, 
    p_amount numeric, 
    p_month text
)
RETURNS jsonb AS $$
DECLARE
    v_total numeric;
    v_discount numeric;
    v_paid numeric;
    v_effective_total numeric;
    v_new_status text;
BEGIN
    -- 1. Log the Payment record
    INSERT INTO payments (student_subject_id, amount, payment_month, created_at)
    VALUES (p_student_subject_id, p_amount, p_month, now());

    -- 2. Fetch current amounts to calculate new status
    SELECT total_amount, COALESCE(discount_amount, 0), paid_amount 
    INTO v_total, v_discount, v_paid
    FROM student_subjects WHERE id = p_student_subject_id;

    v_effective_total := v_total - v_discount;
    v_paid := v_paid + p_amount;

    IF v_paid >= v_effective_total THEN
        v_new_status := 'PAID';
    ELSIF v_paid > 0 THEN
        v_new_status := 'PARTIAL';
    ELSE
        v_new_status := 'UNPAID';
    END IF;

    -- 3. Update status and paid_amount
    UPDATE student_subjects 
    SET payment_status = v_new_status,
        paid_amount = v_paid,
        monthly_sessions_used = CASE WHEN v_new_status = 'PAID' THEN 0 ELSE monthly_sessions_used END,
        last_payment_month = p_month
    WHERE id = p_student_subject_id;

    RETURN jsonb_build_object('success', true, 'new_status', v_new_status);
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql;

-- 6. [UTILITY] Cascading Student Deletion (v5)
CREATE OR REPLACE FUNCTION delete_student_cascade_v5(p_student_id uuid)
RETURNS jsonb AS $$
BEGIN
    -- Order: attendance -> payments -> subjects -> student
    DELETE FROM attendance WHERE student_subject_id IN (SELECT id FROM student_subjects WHERE student_id = p_student_id);
    DELETE FROM payments WHERE student_subject_id IN (SELECT id FROM student_subjects WHERE student_id = p_student_id);
    DELETE FROM student_subjects WHERE student_id = p_student_id;
    DELETE FROM students WHERE id = p_student_id;
    
    RETURN jsonb_build_object('success', true);
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. [SECURITY] RLS Policies for Public/Anon
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

-- Allow all (anon)
DROP POLICY IF EXISTS "Public Students" ON students;
CREATE POLICY "Public Students" ON students FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Subjects" ON student_subjects;
CREATE POLICY "Public Subjects" ON student_subjects FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Attendance" ON attendance;
CREATE POLICY "Public Attendance" ON attendance FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Payments" ON payments;
CREATE POLICY "Public Payments" ON payments FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Schedules" ON schedules;
CREATE POLICY "Public Schedules" ON schedules FOR ALL TO anon USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public Teachers" ON teachers;
CREATE POLICY "Public Teachers" ON teachers FOR ALL TO anon USING (true) WITH CHECK (true);

-- Permissions
GRANT EXECUTE ON FUNCTION confirm_payment TO anon;
GRANT EXECUTE ON FUNCTION delete_student_cascade_v5 TO anon;

-- [COLLECTION] Daily Handovers Table
CREATE TABLE IF NOT EXISTS daily_handovers (
    handover_date DATE PRIMARY KEY,
    total_collected NUMERIC NOT NULL,
    is_received BOOLEAN DEFAULT FALSE,
    received_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE daily_handovers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public Handovers" ON daily_handovers;
CREATE POLICY "Public Handovers" ON daily_handovers FOR ALL TO anon USING (true) WITH CHECK (true);
