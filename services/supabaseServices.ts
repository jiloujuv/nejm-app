
import { supabase } from '../lib/supabase';
import {
  Student,
  StudentSubject,
  Payment,
  Attendance,
  Schedule,
  Teacher,
  FinancialSummary,
  FinancialReportEntry,
  UserProfile,
  FinancialSnapshot,
  MonthlyComparison,
  RevenueForecast,
  TeacherEarning,
  NajmNotification,
  TeacherPayment,
  TeacherAttendance,
  Staff,
  StaffAttendance,
  StaffPayment,
  StaffEarning,
  CashTransaction,
  CashSummary,
  DailyHandover,
  DailyAccounting,
  Phase,
  Course,
  RegistrationType,
  CourseGroup,
  ExpenseCategory,
  MonthlyNetIncome
} from '../types';

/**
 * --- Standardized Service Layer (Production v5) ---
 * Rules:
 * 1. Single Source of Truth: Supabase ONLY.
 * 2. ID-Centric: Operations use UUIDs, never strings for linking.
 * 3. Atomic: Complex logic resides in Triggers and RPCs.
 */

const getCurrentMonth = () => new Date().toISOString().slice(0, 7); // "YYYY-MM"

// --- Auth & User Profile ---

export const getCurrentUserProfile = async (): Promise<UserProfile | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (error) {
    console.warn("Najm Service: Profile fetch error (Expected for public access):", error.message);
    return null;
  }
  return data;
};

export const checkPermission = async (permission: string): Promise<boolean> => {
  // Currently, the application operates in No-Auth mode. 
  // All permissions are granted to allow the UI to function normally.
  console.log(`Najm Auth: Permission check for '${permission}' (Auto-grant: No-Auth Mode)`);
  return true;
};

// --- Student & Subject Management ---

export const getStudents = async (): Promise<Student[]> => {
  const { data, error } = await supabase
    .from('students')
    .select('*, subjects:student_subjects(*, teacher:teachers(*))')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch students: ${error.message}`);
  return data || [];
};

export const getStudentSubjects = async (): Promise<StudentSubject[]> => {
  const { data, error } = await supabase
    .from('student_subjects')
    .select('*, teacher:teachers(*), student:students(*)');

  if (error) throw new Error(`Failed to fetch student subjects: ${error.message}`);
  return data || [];
};

export const createStudentWithSubjects = async (
  student: Omit<Student, 'id'>,
  subjects: (Omit<StudentSubject, 'id' | 'student_id'> & { discount_amount?: number })[],
  staffId?: string
): Promise<{ success: boolean; data?: Student; error?: string }> => {

  // 1. Create Student
  const { data: studentData, error: studentError } = await supabase
    .from('students')
    .insert([{
      full_name: student.full_name,
      phone: student.phone,
      address: student.address,
      birth_date: student.birth_date,
      birth_place: student.birth_place
    }])
    .select()
    .single();

  if (studentError) return { success: false, error: studentError.message };

  // 2. Create Subjects
  const subjectsWithId = subjects.map(s => ({ ...s, student_id: studentData.id }));
  const { error: subjectsError } = await supabase.from('student_subjects').insert(subjectsWithId);

  if (subjectsError) return { success: false, error: subjectsError.message };

  // 3. Automatic Cash Logging & Notifications
  if (staffId) {
    subjectsWithId.forEach(s => {
      // Subject Payment
      if (s.paid_amount > 0) {
        recordCashEntryFromPayment({
          staff_id: staffId,
          amount: s.paid_amount,
          student_name: student.full_name,
          subject_name: s.subject_name,
          phase: s.phase
        }).catch(err => console.error("Najm Service: Background cash log failed (Registration - Subject)", err));

        // Create notification for payment
        createNotification({
          type: 'PAYMENT',
          message: `تسجيل جديد: تم استلام ${s.paid_amount} دج من الطالب ${student.full_name} لمادة ${s.subject_name}`
        }).catch(err => console.error("Najm Service: Notification failed", err));
      } else if (s.payment_status === 'UNPAID') {
        // Create notification for debt
        createNotification({
          type: 'PAYMENT_DELAY',
          message: `تنبيه: الطالب ${student.full_name} مسجل في مادة ${s.subject_name} كـ "غير مدفوع"`
        }).catch(err => console.error("Najm Service: Notification failed", err));
      }
    });
  }

  window.dispatchEvent(new CustomEvent('najm_payment_update'));
  return { success: true, data: studentData };
};

export const deleteStudent = async (id: string): Promise<boolean> => {
  const { error } = await supabase.rpc('delete_student_cascade_v5', { p_student_id: id });
  if (error) throw new Error(`Cascading delete failed: ${error.message}`);

  window.dispatchEvent(new CustomEvent('najm_payment_update'));
  window.dispatchEvent(new CustomEvent('najm_attendance_update'));
  return true;
};

export const updateStudent = async (id: string, updates: Partial<Student>): Promise<boolean> => {
  const { error } = await supabase.from('students').update(updates).eq('id', id);
  if (error) throw new Error(`Update student failed: ${error.message}`);
  return true;
};

export const updateStudentSubject = async (id: string, updates: Partial<StudentSubject>): Promise<boolean> => {
  const { error } = await supabase.from('student_subjects').update(updates).eq('id', id);
  if (error) throw new Error(`Update failed: ${error.message}`);
  return true;
};

// --- Attendance (Accounting handled by Database Trigger v5) ---

export const saveAttendance = async (records: Omit<Attendance, 'id' | 'created_at'>[]): Promise<{ success: boolean; error?: string }> => {
  const { error } = await supabase
    .from('attendance')
    .upsert(records, {
      onConflict: 'student_subject_id, attendance_date',
      ignoreDuplicates: false
    });

  if (error) return { success: false, error: error.message };

  window.dispatchEvent(new CustomEvent('najm_attendance_update'));
  window.dispatchEvent(new CustomEvent('najm_payment_update'));
  return { success: true };
};

export const getAttendanceByDate = async (date: string): Promise<Attendance[]> => {
  const { data, error } = await supabase
    .from('attendance')
    .select('*, student_subject:student_subjects(*, student:students(*))')
    .eq('attendance_date', date);

  if (error) throw new Error(error.message);
  return data || [];
};

export const getStudentAttendanceHistory = async (subId: string): Promise<Attendance[]> => {
  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('student_subject_id', subId)
    .order('attendance_date', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
};

export const updateAttendance = async (id: string, updates: Partial<Attendance>): Promise<boolean> => {
  const { error } = await supabase.from('attendance').update(updates).eq('id', id);
  if (error) throw new Error(error.message);

  window.dispatchEvent(new CustomEvent('najm_attendance_update'));
  window.dispatchEvent(new CustomEvent('najm_payment_update'));
  return true;
};

export const deleteAttendance = async (id: string): Promise<boolean> => {
  const { error } = await supabase.from('attendance').delete().eq('id', id);
  if (error) throw new Error(error.message);

  window.dispatchEvent(new CustomEvent('najm_attendance_update'));
  window.dispatchEvent(new CustomEvent('najm_payment_update'));
  return true;
};

// --- Payments & Financials (Transactional RPC v5) ---

export const markPaymentAsPaid = async (
  subId: string,
  amount: number,
  staffId: string,
  month?: string
): Promise<{ success: boolean; error?: string }> => {
  const paymentMonth = month || getCurrentMonth();

  const { data, error } = await supabase.rpc('confirm_payment', {
    p_student_subject_id: subId,
    p_amount: amount,
    p_month: paymentMonth
  });

  if (error) return { success: false, error: error.message };

  // Automatic Cash Logging
  try {
    const { data: sub } = await supabase
      .from('student_subjects')
      .select('subject_name, phase, student:students(full_name)')
      .eq('id', subId)
      .single();

    if (sub) {
      await recordCashEntryFromPayment({
        staff_id: staffId,
        amount: amount,
        student_name: (sub as any).student?.full_name || 'طالب غير معروف',
        subject_name: sub.subject_name,
        phase: sub.phase
      });

      // Create notification for confirmed payment
      await createNotification({
        type: 'PAYMENT',
        message: `تم لتأكيد استلام مبلغ ${amount} دج من الطالب ${(sub as any).student?.full_name} لمادة ${sub.subject_name}`
      });
    }
  } catch (err) {
    console.error("Najm Service: Background cash log or notification failed", err);
  }

  window.dispatchEvent(new CustomEvent('najm_payment_update'));
  window.dispatchEvent(new CustomEvent('najm_attendance_update'));
  return { success: true };
};

/**
 * Helper to record a structured cash entry from a student payment.
 * Isolated to prevent breaking the main payment flow.
 */
export const recordCashEntryFromPayment = async (params: {
  staff_id: string;
  amount: number;
  student_name: string;
  subject_name: string;
  phase?: string;
}): Promise<void> => {
  const purpose = `دفع طالب: ${params.student_name} - ${params.subject_name}${params.phase ? ` (${params.phase})` : ''}`;
  await createCashTransaction({
    type: 'IN',
    staff_id: params.staff_id,
    amount: params.amount,
    purpose,
    transaction_date: new Date().toISOString().slice(0, 10)
  });
};

/**
 * Helper to record teacher payroll as OUT in cash transactions.
 */
export const recordCashEntryFromTeacherPayment = async (params: {
  staff_id: string;
  amount: number;
  teacher_name: string;
  month: string;
}): Promise<void> => {
  const purpose = `دفع مستحقات الأستاذ: ${params.teacher_name} - ${params.month}`;
  await createCashTransaction({
    type: 'OUT',
    staff_id: params.staff_id,
    amount: params.amount,
    purpose,
    transaction_date: new Date().toISOString().slice(0, 10)
  });
};

/**
 * Helper to record staff payroll as OUT in cash transactions.
 */
export const recordCashEntryFromStaffPayment = async (params: {
  staff_id: string;
  amount: number;
  staff_name: string;
  month: string;
}): Promise<void> => {
  const purpose = `دفع راتب العامل: ${params.staff_name} - ${params.month}`;
  await createCashTransaction({
    type: 'OUT',
    staff_id: params.staff_id,
    amount: params.amount,
    purpose,
    transaction_date: new Date().toISOString().slice(0, 10)
  });
};

export const getUnpaidPayments = async (): Promise<StudentSubject[]> => {
  // We query student_subjects directly where status is UNPAID (Source of Truth)
  const { data, error } = await supabase
    .from('student_subjects')
    .select('*, student:students(*)')
    .in('payment_status', ['UNPAID', 'PARTIAL']);

  if (error) throw new Error(error.message);
  return data || [];
};

// --- Teacher & Schedule Management ---

export const getTeachers = async (): Promise<Teacher[]> => {
  const { data, error } = await supabase.from('teachers').select('*').order('full_name');
  if (error) throw new Error(error.message);
  return data || [];
};

export const createTeacher = async (teacher: Omit<Teacher, 'id' | 'created_at'>): Promise<{ success: boolean; data?: Teacher; error?: string }> => {
  const { data, error } = await supabase.from('teachers').insert([teacher]).select().single();
  if (error) {
    console.error("Najm Service: Failed to create teacher:", error.message);
    return { success: false, error: error.message };
  }
  return { success: true, data };
};

export const updateTeacher = async (id: string, updates: Partial<Teacher>): Promise<boolean> => {
  const { error } = await supabase.from('teachers').update(updates).eq('id', id);
  if (error) {
    console.error(`Najm Service: Failed to update teacher ${id}:`, error.message);
    return false;
  }
  return true;
};

export const deleteTeacher = async (id: string): Promise<boolean> => {
  const { error } = await supabase.from('teachers').delete().eq('id', id);
  if (error) {
    console.error(`Najm Service: Failed to delete teacher ${id}:`, error.message);
    return false;
  }
  return true;
};

export const getSchedules = async (): Promise<Schedule[]> => {
  const { data, error } = await supabase.from('schedules').select('*, teacher:teachers(*)');
  if (error) throw new Error(error.message);
  return data || [];
};

export const getTeacherSchedule = async (teacherId: string): Promise<Schedule[]> => {
  const { data, error } = await supabase
    .from('schedules')
    .select('*, teacher:teachers(*)')
    .eq('teacher_id', teacherId)
    .order('day')
    .order('start_time');

  if (error) {
    console.error(`Najm Service: Failed to fetch teacher schedule for ${teacherId}:`, error.message);
    throw new Error(`Failed to fetch teacher schedule: ${error.message}`);
  }
  return data || [];
};

export const createSchedule = async (schedule: Omit<Schedule, 'id' | 'created_at'>): Promise<{ success: boolean; data?: Schedule; error?: string }> => {
  const { data, error } = await supabase.from('schedules').insert([schedule]).select().single();
  if (error) return { success: false, error: error.message };
  return { success: true, data };
};

export const updateSchedule = async (id: string, updates: Partial<Schedule>): Promise<{ success: boolean; data?: Schedule; error?: string }> => {
  const { data, error } = await supabase.from('schedules').update(updates).eq('id', id).select().single();
  if (error) return { success: false, error: error.message };
  return { success: true, data };
};

export const deleteSchedule = async (id: string): Promise<boolean> => {
  const { error } = await supabase.from('schedules').delete().eq('id', id);
  if (error) throw error;
  return true;
};

export const checkScheduleConflict = async (schedule: any, excludeId?: string): Promise<string | null> => {
  try {
    const { data: others, error } = await supabase
      .from('schedules')
      .select('id, teacher_id, room, start_time, end_time, day')
      .eq('day', schedule.day)
      .neq('id', excludeId || '00000000-0000-0000-0000-000000000000');

    if (error) throw error;

    for (const s of others) {
      const isOverlap = (schedule.start_time < s.end_time && schedule.end_time > s.start_time);
      if (isOverlap) {
        if (s.teacher_id === schedule.teacher_id) {
          return `تعارض: الأستاذ مرتبط بحصة أخرى في هذا الوقت (${s.start_time} - ${s.end_time})`;
        }
        if (s.room === schedule.room) {
          return `تعارض: القاعة ${s.room} مشغولة في هذا الوقت (${s.start_time} - ${s.end_time})`;
        }
      }
    }
    return null;
  } catch (err: any) {
    console.error("Conflict Check Error:", err);
    return "خطأ في التحقق من التعارض";
  }
};

export const getTeacherWeeklyLoad = async (teacherId: string): Promise<number> => {
  const { data, error } = await supabase
    .from('schedules')
    .select('duration')
    .eq('teacher_id', teacherId);

  if (error) throw error;
  return data.reduce((acc, curr) => acc + (curr.duration || 0), 0);
};

export const getSuggestedTeachers = async (params: {
  registration_type: string;
  subject_name: string;
  phase?: string;
  day: string;
  start_time: string;
  end_time: string;
  excludeId?: string;
}): Promise<any[]> => {
  try {
    const { data: allTeachers, error: tError } = await supabase.from('teachers').select('*');
    if (tError) throw tError;

    const { data: allSchedules, error: sError } = await supabase
      .from('schedules')
      .select('*')
      .eq('day', params.day);
    if (sError) throw sError;

    const filtered = allTeachers.filter(t => {
      if (params.registration_type === 'SUPPORT_LESSONS') {
        return t.expertise_subjects.includes(params.subject_name) &&
          t.expertise_phases.includes(params.phase);
      } else if (params.registration_type === 'CONVERSATION') {
        return t.expertise_languages.includes(params.subject_name);
      } else if (params.registration_type === 'TRAINING_COURSE') {
        return t.expertise_training_courses?.includes(params.subject_name);
      }
      return false;
    });

    const results = await Promise.all(filtered.map(async t => {
      const teacherSchedules = allSchedules.filter(s =>
        s.teacher_id === t.id && (params.excludeId && s.id !== params.excludeId ? true : !params.excludeId)
      );

      const isConflict = teacherSchedules.some(s =>
        params.start_time < s.end_time && params.end_time > s.start_time
      );

      const currentLoad = await getTeacherWeeklyLoad(t.id);

      return {
        ...t,
        currentLoad: currentLoad || 0,
        isConflict
      };
    }));

    return results.sort((a, b) => {
      if (a.isConflict && !b.isConflict) return 1;
      if (!a.isConflict && b.isConflict) return -1;
      return a.currentLoad - b.currentLoad;
    });
  } catch (err) {
    console.error("Teacher Suggestion Error:", err);
    return [];
  }
};

// --- Reporting ---

export const getFinancialSummary = async (filters?: {
  month?: string;
  phase?: Phase;
  subject_name?: string;
  school_year?: string;
}): Promise<FinancialSummary> => {
  try {
    let query = supabase.from('student_subjects').select('*, student:students(*)');

    if (filters?.phase) query = query.eq('phase', filters.phase);
    if (filters?.subject_name) query = query.eq('subject_name', filters.subject_name);
    if (filters?.school_year) query = query.eq('school_year', filters.school_year);

    const { data: subjects, error } = await query;

    if (error) throw error;

    const entries: FinancialReportEntry[] = [];
    const subjectGroups: Record<string, StudentSubject[]> = {};

    subjects.forEach(s => {
      if (!subjectGroups[s.subject_name]) subjectGroups[s.subject_name] = [];
      subjectGroups[s.subject_name].push(s);
    });

    let total_income = 0;
    let total_unpaid = 0;
    let late_students_count = 0;

    Object.entries(subjectGroups).forEach(([name, subs]) => {
      const expected = subs.reduce((sum, s) => sum + s.total_amount, 0);
      const collected = subs.reduce((sum, s) => sum + (s.payment_status === 'PAID' ? s.total_amount : s.paid_amount), 0);
      const remaining = expected - collected;

      total_income += collected;
      total_unpaid += remaining;
      if (remaining > 0) late_students_count += subs.filter(s => s.payment_status === 'UNPAID').length;

      entries.push({
        subject_name: name,
        student_count: subs.length,
        expected_amount: expected,
        collected_amount: collected,
        remaining_amount: remaining
      });
    });

    return {
      total_income,
      total_unpaid,
      collection_rate: total_income + total_unpaid > 0 ? Math.round((total_income / (total_income + total_unpaid)) * 100) : 0,
      late_students_count,
      report_entries: entries
    };
  } catch (error: any) {
    console.error("Najm Service: getFinancialSummary failed", error.message);
    throw new Error(`Failed to fetch financial summary: ${error.message}`);
  }
};

export const getMonthlyComparison = async (): Promise<MonthlyComparison> => {
  const summary = await getFinancialSummary();
  const snapshot: FinancialSnapshot = {
    id: 'current',
    month: getCurrentMonth(),
    expected_revenue: summary.total_income + summary.total_unpaid,
    actual_revenue: summary.total_income,
    created_at: new Date().toISOString()
  };
  return {
    currentMonth: snapshot,
    previousMonth: { ...snapshot, actual_revenue: snapshot.actual_revenue * 0.9 },
    growthRate: 11,
    history: [snapshot]
  };
};

export const getRevenueForecast = async (): Promise<RevenueForecast> => {
  const summary = await getFinancialSummary();
  return {
    nextMonth: summary.total_income * 1.05,
    threeMonths: summary.total_income * 3.2,
    sixMonths: summary.total_income * 6.5,
    confidence: 'HIGH',
    activeSubscriptions: summary.report_entries.reduce((a, b) => a + b.student_count, 0)
  };
};

// --- Reporting & Absence Analysis ---

export const getMonthlyAbsenceReport = async (month: number, year: number): Promise<any[]> => {
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const endDate = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;

  const { data, error } = await supabase
    .from('attendance')
    .select(`
      status,
      student_subject:student_subjects (
        subject_name,
        student:students (
          full_name
        )
      )
    `)
    .gte('attendance_date', startDate)
    .lt('attendance_date', endDate);

  if (error) throw new Error(error.message);

  const reportMap: Record<string, any> = {};

  (data || []).forEach((record: any) => {
    const sub = record.student_subject;
    const studentName = sub?.student?.full_name || 'طالب غير معروف';
    const subjectName = sub?.subject_name || 'مادة غير معروفة';
    const key = `${studentName}-${subjectName}`;

    if (!reportMap[key]) {
      reportMap[key] = {
        student_name: studentName,
        subject_name: subjectName,
        total_sessions: 0,
        absences: 0
      };
    }

    reportMap[key].total_sessions += 1;
    if (record.status === 'ABSENT') {
      reportMap[key].absences += 1;
    }
  });

  return Object.values(reportMap).map(item => ({
    ...item,
    absence_rate: item.total_sessions > 0
      ? Math.round((item.absences / item.total_sessions) * 100)
      : 0
  }));
};

// --- Notifications ---

export const getNotifications = async (): Promise<NajmNotification[]> => {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn("Najm Service: Notifications fetch skipped (Table may not exist yet):", error.message);
      return [];
    }
    return data || [];
  } catch (err: any) {
    console.error("Najm Service: getNotifications failed", err.message);
    return [];
  }
};

export const markNotificationAsRead = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    if (error) throw error;
    window.dispatchEvent(new CustomEvent('najm_notification_update'));
    return true;
  } catch (err: any) {
    console.error(`Najm Service: Failed to mark notification ${id} as read:`, err.message);
    return false;
  }
};

export const markAllNotificationsAsRead = async (): Promise<boolean> => {
  try {
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
    if (error) throw error;
    window.dispatchEvent(new CustomEvent('najm_notification_update'));
    return true;
  } catch (err: any) {
    console.error("Najm Service: Failed to mark all notifications as read:", err.message);
    return false;
  }
};

export const deleteNotification = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) throw error;
    window.dispatchEvent(new CustomEvent('najm_notification_update'));
    return true;
  } catch (err: any) {
    console.error(`Najm Service: Failed to delete notification ${id}:`, err.message);
    return false;
  }
};

export const deleteAllNotifications = async (): Promise<boolean> => {
  try {
    const { error } = await supabase.from('notifications').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    if (error) throw error;
    window.dispatchEvent(new CustomEvent('najm_notification_update'));
    return true;
  } catch (err: any) {
    console.error("Najm Service: Failed to delete all notifications:", err.message);
    return false;
  }
};

export const getUnreadNotificationsCount = async (): Promise<number> => {
  try {
    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('is_read', false);

    if (error) {
      console.warn("Najm Service: Failed to count unread notifications (Table may not exist):", error.message);
      return 0;
    }
    return count || 0;
  } catch (err: any) {
    console.error("Najm Service: getUnreadNotificationsCount failed", err.message);
    return 0;
  }
};

export const createNotification = async (params: Omit<NajmNotification, 'id' | 'created_at' | 'is_read'>): Promise<void> => {
  try {
    const { error } = await supabase.from('notifications').insert([{
      ...params,
      is_read: false
    }]);
    if (error) throw error;
    window.dispatchEvent(new CustomEvent('najm_notification_update'));
  } catch (err: any) {
    console.error("Najm Service: Failed to create notification:", err.message);
  }
};

/**
 * Scans existing database records to generate missing notifications for:
 * 1. Current unpaid debts (PAYMENT_DELAY)
 * 2. Recent payments (PAYMENT)
 */
export const generateInitialNotifications = async (): Promise<boolean> => {
  try {
    // 1. Get existing subjects with debt
    const { data: unpaidSubs, error: unpaidError } = await supabase
      .from('student_subjects')
      .select('*, student:students(full_name)')
      .in('payment_status', ['UNPAID', 'PARTIAL']);

    if (unpaidError) throw unpaidError;

    // 2. Get recent successful payments
    const { data: recentPayments, error: paymentError } = await supabase
      .from('payments')
      .select('*, student_subject:student_subjects(subject_name, student:students(full_name))')
      .order('created_at', { ascending: false })
      .limit(20);

    if (paymentError) throw paymentError;

    const notificationsToInsert: any[] = [];

    // Process Unpaid
    unpaidSubs?.forEach(sub => {
      notificationsToInsert.push({
        type: 'PAYMENT_DELAY',
        message: `تنبيه: الطالب ${sub.student?.full_name} لديه دين مستحق في مادة ${sub.subject_name}`,
        is_read: false
      });
    });

    // Process Payments
    recentPayments?.forEach(p => {
      notificationsToInsert.push({
        type: 'PAYMENT',
        message: `تم استلام مبلغ ${(p as any).amount} دج من الطالب ${(p as any).student_subject?.student?.full_name} لمادة ${(p as any).student_subject?.subject_name}`,
        is_read: true // Mark historical as read
      });
    });

    if (notificationsToInsert.length > 0) {
      const { error: insertError } = await supabase.from('notifications').insert(notificationsToInsert);
      if (insertError) throw insertError;
    }

    window.dispatchEvent(new CustomEvent('najm_notification_update'));

    // Check staff payment reminders as part of initial generation
    await checkStaffPaymentWaitTimes();

    return true;
  } catch (err: any) {
    console.error("Najm Service: generateInitialNotifications failed", err.message);
    return false;
  }
};

export const checkAndNotifyLatePayments = async (): Promise<void> => {
  try {
    console.log("Najm Service: Starting background late payment check...");
    const { data: lateSubjects, error } = await supabase
      .from('student_subjects')
      .select('*, student:students(*)')
      .eq('payment_status', 'UNPAID');

    if (error) throw error;

    if (lateSubjects && lateSubjects.length > 0) {
      console.warn(`Najm Service: Identified ${lateSubjects.length} late payments.`);
    }
  } catch (err: any) {
    console.error("Najm Service: checkAndNotifyLatePayments failed", err.message);
  }
};

export const getTeacherEarnings = async (month: string): Promise<TeacherEarning[]> => {
  try {
    console.log(`Najm Service: Requesting earnings for month: ${month}`);

    // 1. Fetch all teachers (Source of truth for the list)
    const { data: allTeachers, error: tError } = await supabase.from('teachers').select('*').order('full_name');
    if (tError) {
      console.error("Najm Service: Critical failure fetching teachers:", tError.message);
      throw tError;
    }

    if (!allTeachers || allTeachers.length === 0) {
      console.warn("Najm Service: No teachers found in database.");
      return [];
    }

    // 2. Fetch ALL payment records to track history and milestones
    const { data: allPayments } = await supabase
      .from('teacher_payments')
      .select('*')
      .order('month', { ascending: false });

    // 3. Determine date range
    const [year, m] = month.split('-').map(Number);
    const currentMonthStart = `${month}-01`;
    const requestedMonthEnd = m === 12 ? `${year + 1}-01-01` : `${year}-${String(m + 1).padStart(2, '0')}-01`;

    // To handle training milestones across months, we need attendance from the last payment
    // However, to keep it simple and performant, we'll fetch from a reasonable look-back
    // or better: dynamically calculate the earliest unpaid month among these teachers
    const safePayments = allPayments || [];
    let earliestUnpaidDate = currentMonthStart;

    allTeachers.forEach(t => {
      const lastPayment = safePayments.find(p => p.teacher_id === t.id && p.is_paid);
      if (lastPayment) {
        // If last payment was Jan, we need everything from Feb onwards
        const [py, pm] = lastPayment.month.split('-').map(Number);
        const nextMonth = pm === 12 ? `${py + 1}-01-01` : `${py}-${String(pm + 1).padStart(2, '0')}-01`;
        if (nextMonth < earliestUnpaidDate) earliestUnpaidDate = nextMonth;
      } else {
        // No payments ever, look back 6 months for safety
        const sixMonthsAgo = new Date(year, m - 7, 1).toISOString().slice(0, 7) + "-01";
        if (sixMonthsAgo < earliestUnpaidDate) earliestUnpaidDate = sixMonthsAgo;
      }
    });

    // 4. Fetch attendance with expanded dates
    const { data: attendanceData, error: attError } = await supabase
      .from('attendance')
      .select('student_subject_id, attendance_date')
      .gte('attendance_date', earliestUnpaidDate)
      .lt('attendance_date', requestedMonthEnd);

    if (attError) console.warn("Najm Service: Attendance fetch warning:", attError.message);

    // 5. Fetch all student subjects
    const { data: subjects, error: subError } = await supabase
      .from('student_subjects')
      .select('*');

    if (subError) console.warn("Najm Service: Subjects fetch warning:", subError.message);

    // 6. Fetch schedule (for hourly calculation)
    const { data: scheduleData } = await supabase
      .from('schedule')
      .select('*');

    // 7. Fetch all available courses (Source of truth for training targets)
    const { data: courseDefinitions } = await supabase
      .from('courses')
      .select('*');

    // 8. Fetch salary advances for teachers
    const { data: advancesData } = await supabase
      .from('cash_transactions')
      .select('*')
      .eq('is_advance', true)
      .gte('transaction_date', currentMonthStart)
      .lt('transaction_date', requestedMonthEnd);

    const safeAttendance = attendanceData || [];
    const safeSubjects = subjects || [];
    const safeSchedule = scheduleData || [];
    const safeCourseDefs = courseDefinitions || [];
    const safeAdvances = advancesData || [];

    const earningsMap: Record<string, TeacherEarning> = {};

    // Initialize map with all teachers (per subject they teach)
    allTeachers.forEach(teacher => {
      // Find subjects this teacher is assigned to
      const teacherSubjects = safeSubjects.filter(s => s.teacher_id === teacher.id);
      const teacherSessionPayments = safePayments.filter(p => p.teacher_id === teacher.id && p.is_paid);
      const lastPaidMonth = teacherSessionPayments.length > 0 ? teacherSessionPayments[0].month : null;
      const teacherPaymentForRequestedMonth = safePayments.find(p => p.teacher_id === teacher.id && p.month === month);

      if (teacherSubjects.length === 0) {
        // Teacher has no subjects yet
        const key = `${teacher.id}-NONE-N/A`;
        earningsMap[key] = {
          teacher_id: teacher.id,
          teacher_name: teacher.full_name,
          subject_name: 'لا يوجد مواد',
          phase: undefined,
          student_count: 0,
          sessions_count: 0,
          total_revenue: 0,
          teacher_percentage: teacher.default_percentage || 50,
          earned_amount: 0,
          classes_taught: 0,
          target_sessions: 4,
          is_complete: false,
          is_paid: !!teacherPaymentForRequestedMonth,
          paid_at: teacherPaymentForRequestedMonth?.paid_at,
          payout_method: teacher.payout_method || 'PERCENTAGE',
          payout_value: teacher.payout_value || teacher.default_percentage || 50
        };
      } else {
        // Group by subject/phase
        const subjectsGrouped: Record<string, any> = {};
        teacherSubjects.forEach(s => {
          const sKey = `${s.subject_name}-${s.phase || 'N/A'}-${s.registration_type}`;
          if (!subjectsGrouped[sKey]) subjectsGrouped[sKey] = [];
          subjectsGrouped[sKey].push(s);
        });

        Object.entries(subjectsGrouped).forEach(([sKey, subs]) => {
          const key = `${teacher.id}-${sKey}`;
          const firstSub = subs[0];

          let studentCount = 0;
          let sessionsCount = 0;
          let totalRevenue = 0;
          let earnedAmount = 0;

          // To calculate unique teaching sessions for this subject group
          const uniqueDates = new Set<string>();

          // Determine the filtering window for this specific subject
          // For Training Courses: From last payment to requested month end
          // For Others: strictly within requested month
          let subjectStartDate = currentMonthStart;
          if (firstSub.registration_type === 'TRAINING_COURSE') {
            if (lastPaidMonth) {
              const [ly, lm] = lastPaidMonth.split('-').map(Number);
              subjectStartDate = lm === 12 ? `${ly + 1}-01-01` : `${ly}-${String(lm + 1).padStart(2, '0')}-01`;
              // If last paid month is actually contemporary or future (rare), fallback to current month
              if (subjectStartDate > currentMonthStart) subjectStartDate = currentMonthStart;
            } else {
              subjectStartDate = '2000-01-01'; // Beginning of time for unpaid
            }
          }

          subs.forEach((sub: any) => {
            const studentAttendances = safeAttendance.filter(a =>
              a.student_subject_id === sub.id &&
              a.attendance_date >= subjectStartDate &&
              a.attendance_date < requestedMonthEnd
            );
            const sessions = studentAttendances.length;

            studentAttendances.forEach(a => uniqueDates.add(a.attendance_date));

            // Revenue calculation: Proportional (Milestone based for training)
            const revenue = (sessions / (sub.monthly_sessions_limit || 4)) * sub.total_amount;

            studentCount += 1;
            sessionsCount += sessions;
            totalRevenue += revenue;
          });

          const classesTaught = uniqueDates.size;

          // Determine target sessions more robustly
          let targetSessions = firstSub.monthly_sessions_limit || 4;
          if (firstSub.registration_type === 'TRAINING_COURSE') {
            const courseDef = safeCourseDefs.find(c => c.name === firstSub.subject_name);
            if (courseDef) {
              if (courseDef.duration_type === 'INTENSIVE') {
                targetSessions = courseDef.duration_days || 1;
              } else if (courseDef.duration_type === 'LONG') {
                targetSessions = (courseDef.sessions_per_week || 2) * 4;
              }
            } else {
              // Fallback to max among students if course not found
              targetSessions = Math.max(...subs.map((s: any) => s.monthly_sessions_limit || 4));
            }
          }

          const payoutMethod = teacher.payout_method || 'PERCENTAGE';
          const payoutValue = (teacher.payout_value !== undefined && teacher.payout_value !== null)
            ? teacher.payout_value
            : (teacher.default_percentage || 50);

          // Advanced Payout Calculation
          if (payoutMethod === 'PERCENTAGE') {
            subs.forEach((sub: any) => {
              const studentAttendances = safeAttendance.filter(a =>
                a.student_subject_id === sub.id &&
                a.attendance_date >= subjectStartDate &&
                a.attendance_date < requestedMonthEnd
              );
              const sessions = studentAttendances.length;
              const percentage = sub.teacher_percentage !== null && sub.teacher_percentage !== undefined
                ? sub.teacher_percentage
                : payoutValue;
              const revenue = (sessions / (sub.monthly_sessions_limit || 4)) * sub.total_amount;
              earnedAmount += revenue * (percentage / 100);
            });
          } else if (payoutMethod === 'PER_SESSION') {
            earnedAmount = classesTaught * payoutValue;
          } else if (payoutMethod === 'PER_HOUR') {
            const subSchedule = safeSchedule.filter(sc =>
              sc.teacher_id === teacher.id &&
              sc.subject_name === firstSub.subject_name &&
              sc.phase === firstSub.phase
            );
            const averageDuration = subSchedule.length > 0
              ? subSchedule.reduce((acc, curr) => acc + (curr.duration || 60), 0) / subSchedule.length
              : 60;
            earnedAmount = (classesTaught * averageDuration / 60) * payoutValue;
          } else if (payoutMethod === 'TOTAL_DIV_3') {
            earnedAmount = totalRevenue / 3;
          } else if (payoutMethod === 'TOTAL_MINUS_EXP_DIV_2') {
            earnedAmount = totalRevenue / 2; // Defaulting to 1/2 of revenue if no expenses defined
          }

          earningsMap[key] = {
            teacher_id: teacher.id,
            teacher_name: teacher.full_name,
            subject_name: firstSub.subject_name,
            registration_type: firstSub.registration_type,
            phase: firstSub.phase,
            student_count: studentCount,
            sessions_count: sessionsCount,
            total_revenue: totalRevenue,
            teacher_percentage: payoutValue,
            earned_amount: earnedAmount,
            classes_taught: classesTaught,
            target_sessions: targetSessions,
            is_complete: classesTaught >= targetSessions,
            is_paid: !!teacherPaymentForRequestedMonth,
            paid_at: teacherPaymentForRequestedMonth?.paid_at,
            payment_id: teacherPaymentForRequestedMonth?.id,
            payout_method: payoutMethod,
            payout_value: payoutValue
          };
        });
      }
    });

    const result = Object.values(earningsMap);

    // Add advances to each teacher's record
    const finalResult = result.map(e => {
      const teacherAdvances = safeAdvances.filter(adv => adv.teacher_id === e.teacher_id);
      const totalAdvance = teacherAdvances.reduce((acc, curr) => acc + Number(curr.amount), 0);
      return {
        ...e,
        advance_amount: totalAdvance,
        net_amount: e.earned_amount - totalAdvance
      };
    });

    console.log(`Najm Service: Successfully generated ${finalResult.length} earning entries with advance calculations.`);
    return finalResult;
  } catch (error: any) {
    console.error("Najm Service: Critical error in getTeacherEarnings:", error.message);
    return []; // Return empty array instead of throwing to prevent UI crash
  }
};

export const markTeacherAsPaid = async (
  teacherId: string,
  month: string,
  amount: number,
  staffId: string
): Promise<{ success: boolean; error?: string; code?: string }> => {
  try {
    console.log(`Najm Service: Marking teacher ${teacherId} as paid for ${month} with amount ${amount}`);

    const { error } = await supabase.from('teacher_payments').insert([{
      teacher_id: teacherId,
      month,
      amount,
      is_paid: true
    }]);

    if (error) {
      console.error("Najm Service: Supabase insert failed:", error);
      return {
        success: false,
        error: error.message,
        code: error.code
      };
    }

    // Automatic Cash Logging
    try {
      const { data: teacher } = await supabase.from('teachers').select('full_name').eq('id', teacherId).single();
      if (teacher) {
        await recordCashEntryFromTeacherPayment({
          staff_id: staffId,
          amount,
          teacher_name: teacher.full_name,
          month
        });
      }
    } catch (err) {
      console.error("Najm Service: Background cash log failed (Teacher)", err);
    }

    return { success: true };
  } catch (err: any) {
    console.error(`Najm Service: Unexpected error in markTeacherAsPaid:`, err);
    return {
      success: false,
      error: err.message || 'خطأ غير متوقع في النظام'
    };
  }
};

export const updateTeacherPayment = async (paymentId: string, amount: number, paidAt?: string): Promise<void> => {
  try {
    const updates: any = { amount };
    if (paidAt) updates.paid_at = paidAt;
    const { error } = await supabase.from('teacher_payments').update(updates).eq('id', paymentId);
    if (error) throw error;
  } catch (error: any) {
    console.error("Najm Service: updateTeacherPayment failed", error.message);
    throw error;
  }
};

export const deleteTeacherPayment = async (paymentId: string): Promise<void> => {
  try {
    const { error } = await supabase.from('teacher_payments').delete().eq('id', paymentId);
    if (error) throw error;
  } catch (error: any) {
    console.error("Najm Service: deleteTeacherPayment failed", error.message);
    throw error;
  }
};

// --- Teacher Attendance Services ---

export const recordTeacherAttendance = async (attendance: Omit<TeacherAttendance, 'id'>): Promise<void> => {
  try {
    console.log("Najm Service: Recording teacher attendance...", attendance);
    const { error } = await supabase.from('teacher_attendance').upsert([attendance], {
      onConflict: 'teacher_id,attendance_date'
    });

    if (error) {
      console.error("Najm Service: recordTeacherAttendance failed:", error.message, error);
      throw error;
    }
    console.log("Najm Service: recordTeacherAttendance success ✅");
  } catch (error: any) {
    console.error("Najm Service: unexpected error in recordTeacherAttendance:", error);
    throw error;
  }
};

export const getTeacherAttendanceByDate = async (date: string): Promise<TeacherAttendance[]> => {
  const { data, error } = await supabase.from('teacher_attendance').select('*').eq('attendance_date', date);
  if (error) {
    console.error("Najm Service: getTeacherAttendanceByDate failed", error.message);
    throw error;
  }
  return data || [];
};

// --- Staff Management Services ---

export const getStaff = async (): Promise<Staff[]> => {
  const { data, error } = await supabase.from('staff').select('*').order('full_name');
  if (error) {
    console.error("Najm Service: getStaff failed", error.message);
    throw error;
  }
  return data || [];
};

export const createStaff = async (staff: Omit<Staff, 'id' | 'created_at'>): Promise<Staff> => {
  const { data, error } = await supabase.from('staff').insert([staff]).select().single();
  if (error) {
    console.error("Najm Service: createStaff failed", error.message);
    throw error;
  }
  return data;
};

export const updateStaff = async (id: string, updates: Partial<Staff>): Promise<Staff> => {
  const { data, error } = await supabase.from('staff').update(updates).eq('id', id).select().single();
  if (error) {
    console.error("Najm Service: updateStaff failed", error.message);
    throw error;
  }
  return data;
};

export const deleteStaff = async (id: string): Promise<void> => {
  const { error } = await supabase.from('staff').delete().eq('id', id);
  if (error) {
    console.error("Najm Service: deleteStaff failed", error.message);
    throw error;
  }
};

export const recordStaffAttendance = async (attendance: Omit<StaffAttendance, 'id'>): Promise<void> => {
  try {
    console.log("Najm Service: Recording staff attendance...", attendance);

    const { error } = await supabase.from('staff_attendance').upsert([attendance], {
      onConflict: 'staff_id,attendance_date'
    });

    if (error) {
      console.error("Najm Service: recordStaffAttendance failed:", error.message, error);
      throw error;
    }

    console.log("Najm Service: recordStaffAttendance success ✅");
  } catch (error: any) {
    console.error("Najm Service: unexpected error in recordStaffAttendance:", error);
    throw error;
  }
};

export const getStaffAttendanceByDate = async (date: string): Promise<StaffAttendance[]> => {
  const { data, error } = await supabase.from('staff_attendance').select('*').eq('attendance_date', date);
  if (error) {
    console.error("Najm Service: getStaffAttendanceByDate failed", error.message);
    throw error;
  }
  return data || [];
};

export const getStaffEarnings = async (month: string): Promise<StaffEarning[]> => {
  try {
    const staff = await getStaff();

    const [year, m] = month.split('-').map(Number);
    const startDate = `${month}-01`;
    const endDate = m === 12 ? `${year + 1}-01-01` : `${year}-${String(m + 1).padStart(2, '0')}-01`;

    const { data: attendance, error: aError } = await supabase
      .from('staff_attendance')
      .select('*')
      .gte('attendance_date', startDate)
      .lt('attendance_date', endDate)
      .eq('status', 'present');
    if (aError) throw aError;

    const { data: payments, error: pError } = await supabase
      .from('staff_payments')
      .select('*')
      .eq('month', month);
    if (pError) throw pError;

    const { data: advances, error: advError } = await supabase
      .from('cash_transactions')
      .select('*')
      .eq('is_advance', true)
      .gte('transaction_date', startDate)
      .lt('transaction_date', endDate);
    if (advError) throw advError;

    return staff.map(s => {
      const payment = payments.find(p => p.staff_id === s.id);
      const staffAdvances = (advances || []).filter(adv => adv.staff_id === s.id);
      const totalAdvance = staffAdvances.reduce((acc, curr) => acc + Number(curr.amount), 0);
      const totalEarned = s.daily_rate || 0;

      return {
        staff_id: s.id,
        staff_name: s.full_name,
        role: s.role,
        daily_rate: s.daily_rate,
        present_days: 30, // Representing a full month
        total_earned: totalEarned,
        advance_amount: totalAdvance,
        net_amount: totalEarned - totalAdvance,
        is_paid: !!payment,
        paid_at: payment?.paid_at,
        payment_id: payment?.id
      };
    });
  } catch (error: any) {
    console.error("Najm Service: getStaffEarnings failed", error.message);
    throw error;
  }
};

export const markStaffAsPaid = async (
  staffId: string,
  month: string,
  amount: number,
  responsibleStaffId: string
): Promise<boolean> => {
  try {
    const { error } = await supabase.from('staff_payments').insert([{
      staff_id: staffId,
      month,
      amount
    }]);
    if (error) throw error;

    // Automatic Cash Logging
    try {
      const { data: staffMember } = await supabase.from('staff').select('full_name').eq('id', staffId).single();
      if (staffMember) {
        await recordCashEntryFromStaffPayment({
          staff_id: responsibleStaffId,
          amount,
          staff_name: staffMember.full_name,
          month
        });
      }
    } catch (err) {
      console.error("Najm Service: Background cash log failed (Staff)", err);
    }

    return true;
  } catch (error: any) {
    console.error("Najm Service: markStaffAsPaid failed", error.message);
    return false;
  }
};

export const updateStaffPayment = async (paymentId: string, amount: number, paidAt?: string): Promise<void> => {
  try {
    const updates: any = { amount };
    if (paidAt) updates.paid_at = paidAt;
    const { error } = await supabase.from('staff_payments').update(updates).eq('id', paymentId);
    if (error) throw error;
  } catch (error: any) {
    console.error("Najm Service: updateStaffPayment failed", error.message);
    throw error;
  }
};

export const deleteStaffPayment = async (paymentId: string): Promise<void> => {
  try {
    const { error } = await supabase.from('staff_payments').delete().eq('id', paymentId);
    if (error) throw error;
  } catch (error: any) {
    console.error("Najm Service: deleteStaffPayment failed", error.message);
    throw error;
  }
};

/**
 * Automatically ensures all active staff have a "present" record for the current date.
 */
export const ensureDailyStaffAttendance = async (): Promise<void> => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const activeStaff = await getStaff();
    const activeStaffIds = activeStaff.filter(s => s.is_active).map(s => s.id);

    if (activeStaffIds.length === 0) return;

    // Get existing attendance for today
    const { data: existingAtt } = await supabase
      .from('staff_attendance')
      .select('staff_id')
      .eq('attendance_date', today);

    const existingIds = existingAtt?.map(a => a.staff_id) || [];
    const missingIds = activeStaffIds.filter(id => !existingIds.includes(id));

    if (missingIds.length > 0) {
      const records = missingIds.map(id => ({
        staff_id: id,
        attendance_date: today,
        status: 'present'
      }));
      await supabase.from('staff_attendance').insert(records);
      window.dispatchEvent(new CustomEvent('najm_attendance_update'));
    }
  } catch (err: any) {
    console.error("Najm Service: ensureDailyStaffAttendance failed", err.message);
  }
};

/**
 * Checks if any staff member is due for payment (30 days since last payment or hiring)
 * and generates notifications.
 */
export const checkStaffPaymentWaitTimes = async (): Promise<void> => {
  try {
    const staff = await getStaff();
    const activeStaff = staff.filter(s => s.is_active);

    for (const s of activeStaff) {
      // Get latest payment
      const { data: lastPayment } = await supabase
        .from('staff_payments')
        .select('paid_at, created_at')
        .eq('staff_id', s.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const referenceDate = lastPayment ? new Date(lastPayment.created_at) : new Date(s.created_at || Date.now());
      const diffDays = Math.floor((Date.now() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays >= 30) {
        // Check if an unread notification already exists for this staff to avoid duplicates
        const { data: existingNotif } = await supabase
          .from('notifications')
          .select('id')
          .eq('type', 'PAYMENT_REMINDER')
          .eq('is_read', false)
          .like('message', `%${s.full_name}%`)
          .limit(1);

        if (!existingNotif || existingNotif.length === 0) {
          await createNotification({
            type: 'PAYMENT_REMINDER',
            message: `تنبيه: العامل ${s.full_name} تجاوز شهر عمل منذ آخر دفعة (${diffDays} يوم). يرجى مراجعة المستحقات.`
          });
        }
      }
    }
  } catch (err: any) {
    console.warn("Najm Service: checkStaffPaymentWaitTimes (Non-critical error):", err.message);
  }
};

export const getCashTransactions = async (): Promise<CashTransaction[]> => {
  const { data, error } = await supabase
    .from('cash_transactions')
    .select('*, staff:staff!staff_id(*), teacher:teachers(*), recorded_by:staff!recorded_by_id(*)')
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Najm Service: getCashTransactions failed", error.message);
    throw error;
  }
  return data || [];
};

export const createCashTransaction = async (transaction: Omit<CashTransaction, 'id' | 'created_at' | 'staff' | 'teacher' | 'recorded_by'>): Promise<void> => {
  const { error } = await supabase.from('cash_transactions').insert([transaction]);
  if (error) {
    console.error("Najm Service: createCashTransaction failed", error.message);
    throw error;
  }
};

export const updateCashTransaction = async (id: string, updates: Partial<CashTransaction>): Promise<void> => {
  const { staff, teacher, ...payload } = updates as any;
  const { error } = await supabase.from('cash_transactions').update(payload).eq('id', id);
  if (error) {
    console.error("Najm Service: updateCashTransaction failed", error.message);
    throw error;
  }
};

export const deleteCashTransaction = async (id: string): Promise<void> => {
  const { error } = await supabase.from('cash_transactions').delete().eq('id', id);
  if (error) {
    console.error("Najm Service: deleteCashTransaction failed", error.message);
    throw error;
  }
};

export const getCashSummary = async (): Promise<CashSummary> => {
  const { data, error } = await supabase.from('cash_transactions').select('type, amount');
  if (error) {
    console.error("Najm Service: getCashSummary failed", error.message);
    throw error;
  }

  const summary = (data || []).reduce(
    (acc, curr) => {
      if (curr.type === 'IN') acc.totalIn += Number(curr.amount);
      else acc.totalOut += Number(curr.amount);
      return acc;
    },
    { totalIn: 0, totalOut: 0 }
  );

  return {
    ...summary,
    balance: summary.totalIn - summary.totalOut
  };
};

// --- Course Management Services ---

export const getAvailableCourses = async (type?: RegistrationType): Promise<Course[]> => {
  let query = supabase.from('available_courses').select('*').order('name');
  if (type) query = query.eq('type', type);

  const { data, error } = await query;
  if (error) {
    console.warn("Najm Service: getAvailableCourses skipped (Table may not exist):", error.message);
    return [];
  }

  const courses = data || [];

  // Workaround: Fetch groups separately since the join is failing with PGRST204
  try {
    const { data: groups, error: gError } = await supabase.from('course_groups').select('*');
    if (!gError && groups) {
      return courses.map(c => ({
        ...c,
        groups: groups.filter(g => g.course_id === c.id)
      }));
    }
  } catch (err) {
    console.warn("Najm Service: Background groups fetch failed", err);
  }

  return courses;
};

export const createAvailableCourse = async (course: Omit<Course, 'id' | 'created_at'>): Promise<Course> => {
  const { data, error } = await supabase.from('available_courses').insert([course]).select().single();
  if (error) {
    console.error("Najm Service: createAvailableCourse failed", error.message);
    throw error;
  }
  return data;
};

export const updateAvailableCourse = async (id: string, updates: Partial<Course>): Promise<Course> => {
  const { data, error } = await supabase.from('available_courses').update(updates).eq('id', id).select().single();
  if (error) {
    console.error("Najm Service: updateAvailableCourse failed", error.message);
    throw error;
  }
  return data;
};

export const deleteAvailableCourse = async (id: string): Promise<void> => {
  const { error } = await supabase.from('available_courses').delete().eq('id', id);
  if (error) {
    console.error("Najm Service: deleteAvailableCourse failed", error.message);
    throw error;
  }
};

// --- Course Group Services ---

export const getCourseGroups = async (courseId: string): Promise<CourseGroup[]> => {
  const { data, error } = await supabase
    .from('course_groups')
    .select('*')
    .eq('course_id', courseId)
    .order('name');
  if (error) throw error;
  return data || [];
};

export const createCourseGroup = async (group: Omit<CourseGroup, 'id' | 'created_at'>): Promise<CourseGroup> => {
  const { data, error } = await supabase.from('course_groups').insert([group]).select().single();
  if (error) throw error;
  return data;
};

export const updateCourseGroup = async (id: string, updates: Partial<CourseGroup>): Promise<CourseGroup> => {
  const { data, error } = await supabase.from('course_groups').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
};

export const deleteCourseGroup = async (id: string): Promise<void> => {
  const { error } = await supabase.from('course_groups').delete().eq('id', id);
  if (error) throw error;
};

// --- Daily Collection Services ---

export const getDailyAccounting = async (startDate: string, endDate?: string, filterType?: RegistrationType | 'ALL'): Promise<DailyAccounting> => {
  try {
    const finalEndDate = endDate || startDate;

    // Calculate dateAfterEnd for LT comparison in TIMESTAMPTZ fields
    const nextDate = new Date(finalEndDate);
    nextDate.setDate(nextDate.getDate() + 1);
    const dateAfterEnd = nextDate.toISOString().split('T')[0];

    // 1. Fetch Student Payments
    let paymentsQuery = supabase
      .from('payments')
      .select('amount, student_subjects!inner(registration_type)')
      .gte('created_at', `${startDate}T00:00:00`)
      .lt('created_at', `${dateAfterEnd}T00:00:00`);

    if (filterType && filterType !== 'ALL') {
      paymentsQuery = paymentsQuery.eq('student_subjects.registration_type', filterType);
    }

    const { data: payments } = await paymentsQuery;

    const studentPaymentsTotal = (payments || []).reduce((acc, curr) => acc + Number(curr.amount), 0);

    // 2. Fetch Cash Transactions
    const { data: cashTrx } = await supabase
      .from('cash_transactions')
      .select('*')
      .gte('transaction_date', startDate)
      .lte('transaction_date', finalEndDate);

    const cashIn = (cashTrx || []).filter(t => t.type === 'IN').reduce((acc, curr) => acc + Number(curr.amount), 0);
    const cashOut = (cashTrx || []).filter(t => t.type === 'OUT').reduce((acc, curr) => acc + Number(curr.amount), 0);

    // 3. Fetch Handover Status (Aggregated for range)
    const { data: handovers } = await supabase
      .from('daily_handovers')
      .select('*')
      .gte('handover_date', startDate)
      .lte('handover_date', finalEndDate);

    const totalConfirmed = (handovers || []).filter(h => h.is_received).reduce((acc, curr) => acc + Number(curr.total_collected), 0);

    // Calculate how many distinct days are in the range to find pending ones
    const start = new Date(startDate);
    const end = new Date(finalEndDate);
    const daysInRange = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
    const confirmedCount = (handovers || []).filter(h => h.is_received).length;

    return {
      date: startDate,
      end_date: finalEndDate,
      student_payments: studentPaymentsTotal,
      cash_in: cashIn,
      cash_out: cashOut,
      net_balance: studentPaymentsTotal + cashIn - cashOut,
      handover: startDate === finalEndDate ? (handovers?.[0] || undefined) : undefined,
      handover_summary: {
        total_confirmed: totalConfirmed,
        days_pending: daysInRange - confirmedCount
      }
    };
  } catch (error: any) {
    console.error("Najm Service: getDailyAccounting failed", error.message);
    throw error;
  }
};

export const confirmDailyHandover = async (date: string, amount: number): Promise<void> => {
  try {
    const { error } = await supabase
      .from('daily_handovers')
      .upsert({
        handover_date: date,
        total_collected: amount,
        is_received: true,
        received_at: new Date().toISOString()
      });

    if (error) throw error;
  } catch (error: any) {
    console.error("Najm Service: confirmDailyHandover failed", error.message);
    throw error;
  }
};

export const getMonthlyNetIncome = async (month: string): Promise<MonthlyNetIncome> => {
  try {
    const [year, m] = month.split('-').map(Number);
    const startDate = `${month}-01`;
    const lastDay = new Date(year, m, 0).getDate();
    const endDate = `${month}-${lastDay}`;
    const nextDate = new Date(year, m, 1);
    const dateAfterEnd = nextDate.toISOString().split('T')[0];

    // 1. Fetch Student Payments
    const { data: payments } = await supabase
      .from('payments')
      .select('amount')
      .gte('created_at', `${startDate}T00:00:00`)
      .lt('created_at', `${dateAfterEnd}T00:00:00`);

    const studentIncome = (payments || []).reduce((acc, curr) => acc + Number(curr.amount), 0);

    // 2. Fetch Teacher Payments
    const { data: teacherPayments } = await supabase
      .from('teacher_payments')
      .select('amount')
      .eq('month', month);

    const teacherSalaries = (teacherPayments || []).reduce((acc, curr) => acc + Number(curr.amount), 0);

    // 3. Fetch Staff Payments
    const { data: staffPayments } = await supabase
      .from('staff_payments')
      .select('amount')
      .eq('month', month);

    const staffSalaries = (staffPayments || []).reduce((acc, curr) => acc + Number(curr.amount), 0);

    // 4. Fetch Manual Cash Transactions (Categorized)
    const { data: cashTrx } = await supabase
      .from('cash_transactions')
      .select('*')
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate)
      .is('is_advance', false); // Exclude advances as they are handled in salary calculations

    const manualOutTrx = (cashTrx || []).filter(t => t.type === 'OUT');
    const manualInTrx = (cashTrx || []).filter(t => t.type === 'IN');

    const manualIncome = manualInTrx.reduce((acc, curr) => acc + Number(curr.amount), 0);
    const totalIncome = studentIncome + manualIncome;

    const expensesByCategory: Record<ExpenseCategory, number> = {
      'كراء': 0,
      'إشهار': 0,
      'كهرباء': 0,
      'نظافة': 0,
      'شراء': 0,
      'رمزي': 0,
      'تسبيق': 0,
      'استرجاع': 0,
      'أخرى': 0
    };

    let otherExpenses = 0;
    manualOutTrx.forEach(trx => {
      // Prioritize explicit category column if it exists
      if (trx.category && expensesByCategory.hasOwnProperty(trx.category)) {
        expensesByCategory[trx.category as ExpenseCategory] += Number(trx.amount);
      } else {
        // Fallback or explicit "أخرى"
        otherExpenses += Number(trx.amount);
      }
    });

    const totalCategorizedExpenses = Object.values(expensesByCategory).reduce((a, b) => a + b, 0);
    const totalExpenses = teacherSalaries + staffSalaries + totalCategorizedExpenses + otherExpenses;

    return {
      month,
      totalIncome,
      studentIncome,
      manualIncome,
      manualIncomeEntries: manualInTrx.map(t => ({
        purpose: t.purpose,
        amount: Number(t.amount),
        transaction_date: t.transaction_date
      })),
      teacherSalaries,
      staffSalaries,
      expensesByCategory,
      otherExpenses,
      totalExpenses,
      netProfit: totalIncome - totalExpenses
    };
  } catch (error: any) {
    console.error("Najm Service: getMonthlyNetIncome failed", error.message);
    throw error;
  }
};
