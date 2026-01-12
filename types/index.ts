export type RegistrationType = 'SUPPORT_LESSONS' | 'CONVERSATION' | 'TRAINING_COURSE';
export type ExpenseCategory = 'كراء' | 'إشهار' | 'كهرباء' | 'نظافة' | 'شراء' | 'رمزي' | 'تسبيق' | 'استرجاع' | 'أخرى';
export type Phase = 'PRIMARY' | 'MIDDLE' | 'SECONDARY';
export type ConversationGroup = 'KIDS' | 'ADULTS';
export type Language = 'الإنجليزية' | 'الفرنسية' | 'الألمانية' | 'الإسبانية' | 'الروسية' | 'التركية';
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'TCF' | 'IELTS' | 'NONE';
export type UserRole = 'ADMIN' | 'FINANCE' | 'STAFF';

export const PHASE_SUBJECTS: Record<Phase, string[]> = {
  PRIMARY: ['عربية', 'رياضيات', 'فرنسية', 'إنجليزية'],
  MIDDLE: ['عربية', 'رياضيات', 'فرنسية', 'إنجليزية', 'علوم طبيعية', 'فيزياء', 'تاريخ و جغرافيا'],
  SECONDARY: ['عربية', 'رياضيات', 'فرنسية', 'إنجليزية', 'علوم طبيعية', 'فيزياء', 'فلسفة', 'محاسبة', 'إسبانية', 'إيطالية']
};

export const SUPPORT_SUBJECTS = Array.from(new Set(Object.values(PHASE_SUBJECTS).flat()));
export const CONVERSATION_LANGUAGES: Language[] = ['الإنجليزية', 'الفرنسية', 'الألمانية', 'الإسبانية', 'الروسية', 'التركية'];
export const CONVERSATION_LEVELS: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'TCF', 'IELTS', 'NONE'];

export const ACADEMIC_MAP = {
  PRIMARY: ['أولى', 'ثانية', 'ثالثة', 'رابعة', 'خامسة'],
  MIDDLE: ['أولى', 'ثانية', 'ثالثة', 'رابعة'],
  SECONDARY: ['أولى', 'ثانية', 'ثالثة']
};

export interface CourseGroup {
  id: string;
  course_id: string;
  name: string;
  day: string;
  start_time: string;
  end_time: string;
  created_at?: string;
}

export interface Course {
  id: string;
  name: string;
  type: RegistrationType;
  description?: string;
  default_price?: number;
  duration_type?: 'INTENSIVE' | 'LONG';
  duration_days?: number;
  duration_months?: number;
  sessions_per_week?: number;
  status?: 'ACTIVE' | 'PROGRAMMED' | 'INACTIVE';
  start_date?: string;
  end_date?: string;
  created_at?: string;
  groups?: CourseGroup[];
}

export interface UserProfile {
  id: string;
  user_id: string;
  role: UserRole;
  full_name: string;
}

export interface Student {
  id: string;
  full_name: string;
  phone: string;
  address?: string;
  birth_date?: string;
  birth_place?: string;
  created_at?: string;
  subjects?: StudentSubject[];
}

export interface StudentSubject {
  id: string;
  student_id: string;
  teacher_id?: string;
  registration_type: RegistrationType;
  subject_name: string;
  phase?: Phase;
  school_year?: string;
  language?: Language;
  conversation_group?: ConversationGroup;
  level?: Level;
  monthly_sessions_limit: number;
  monthly_sessions_used: number;
  payment_status: 'PAID' | 'UNPAID' | 'PARTIAL';
  last_payment_month?: string;
  total_amount: number;
  discount_amount?: number;
  paid_amount: number;
  teacher_percentage?: number; // Override percentage for this specific subject
  group_id?: string;
  group_name?: string;
  student?: Student;
  teacher?: Teacher;
  created_at?: string;
}

export interface Teacher {
  id: string;
  full_name: string;
  phone: string;
  expertise_subjects: string[];
  expertise_phases: Phase[];
  expertise_years?: number;
  expertise_languages: Language[];
  expertise_training_courses?: string[];
  max_weekly_hours?: number;
  default_percentage: number;
  payout_method: 'PERCENTAGE' | 'PER_SESSION' | 'PER_HOUR' | 'TOTAL_DIV_3' | 'TOTAL_MINUS_EXP_DIV_2';
  payout_value?: number; // Numeric value for Percentage, Per Session, or Per Hour
  created_at?: string;
}

export interface TeacherAttendance {
  id: string;
  teacher_id: string;
  attendance_date: string;
  status: 'PRESENT' | 'ABSENT';
  created_at?: string;
}

export interface TeacherEarning {
  teacher_id: string;
  teacher_name: string;
  subject_name: string;
  registration_type?: 'SUPPORT_LESSONS' | 'CONVERSATION' | 'TRAINING_COURSE';
  phase?: Phase;
  student_count: number;
  sessions_count: number;
  total_revenue: number;
  teacher_percentage: number;
  earned_amount: number;
  classes_taught: number;
  target_sessions: number;
  is_complete: boolean;
  is_complete_payout?: boolean; // For training milestones
  is_paid: boolean;
  paid_at?: string;
  payment_id?: string;
  payout_method?: 'PERCENTAGE' | 'PER_SESSION' | 'PER_HOUR' | 'TOTAL_DIV_3' | 'TOTAL_MINUS_EXP_DIV_2';
  payout_value?: number;
  advance_amount?: number;
  net_amount?: number;
}

export interface MonthlyNetIncome {
  month: string;
  totalIncome: number;
  studentIncome: number;
  manualIncome: number;
  manualIncomeEntries: { purpose: string; amount: number; transaction_date: string }[];
  teacherSalaries: number;
  staffSalaries: number;
  expensesByCategory: Record<ExpenseCategory, number>;
  otherExpenses: number;
  totalExpenses: number;
  netProfit: number;
}

export interface DailyHandover {
  handover_date: string;
  total_collected: number;
  is_received: boolean;
  received_at?: string;
}

export interface DailyAccounting {
  date: string;
  end_date?: string;
  student_payments: number;
  cash_in: number;
  cash_out: number;
  net_balance: number;
  handover?: DailyHandover;
  handover_summary?: {
    total_confirmed: number;
    days_pending: number;
  };
}

export interface CashTransaction {
  id: string;
  type: 'IN' | 'OUT';
  staff_id?: string;
  teacher_id?: string;
  amount: number;
  purpose: string;
  category?: ExpenseCategory;
  transaction_date: string;
  is_advance?: boolean;
  recorded_by_id?: string;
  created_at?: string;
  staff?: Staff;
  teacher?: Teacher;
  recorded_by?: Staff;
}

export interface CashSummary {
  totalIn: number;
  totalOut: number;
  balance: number;
}

export interface TeacherPayment {
  id: string;
  teacher_id: string;
  month: string;
  amount: number;
  is_paid: boolean;
  paid_at: string;
}

export interface Payment {
  id: string;
  student_subject_id: string;
  amount: number;
  payment_month: string;
  created_at: string;
  student_subject?: StudentSubject;
}

export interface Attendance {
  id: string;
  student_subject_id: string;
  attendance_date: string;
  status: 'PRESENT' | 'ABSENT';
  created_at: string;
  student_subject?: StudentSubject;
}

export interface Schedule {
  id: string;
  teacher_id: string;
  registration_type: RegistrationType;
  subject_name: string;
  phase?: Phase;
  school_year?: string;
  language?: Language;
  level?: Level;
  day: string;
  start_time: string;
  end_time: string;
  duration: number;
  room: string;
  created_at?: string;
  teacher?: Teacher;
}

export interface NajmNotification {
  id: string;
  student_id?: string;
  student_subject_id?: string;
  type: 'PAYMENT' | 'PAYMENT_DELAY' | 'PAYMENT_REMINDER' | 'GENERAL';
  message: string;
  created_at: string;
  is_read: boolean;
  sent_via?: 'APP' | 'SMS' | 'WHATSAPP';
}

export interface MessageLog {
  id: string;
  student_id: string;
  phone: string;
  channel: 'SMS' | 'WHATSAPP';
  message: string;
  status: 'SENT' | 'FAILED';
  created_at: string;
}

export interface FinancialReportEntry {
  subject_name: string;
  student_count: number;
  expected_amount: number;
  collected_amount: number;
  remaining_amount: number;
}

export interface FinancialSummary {
  total_income: number;
  total_unpaid: number;
  collection_rate: number;
  late_students_count: number;
  report_entries: FinancialReportEntry[];
}

export interface FinancialSnapshot {
  id: string;
  month: string;
  expected_revenue: number;
  actual_revenue: number;
  created_at: string;
}

export interface MonthlyComparison {
  currentMonth: FinancialSnapshot;
  previousMonth: FinancialSnapshot;
  growthRate: number;
  history: FinancialSnapshot[];
}

export interface RevenueForecast {
  nextMonth: number;
  threeMonths: number;
  sixMonths: number;
  confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  activeSubscriptions: number;
}

export interface Staff {
  id: string;
  full_name: string;
  role: string;
  phone?: string;
  daily_rate?: number;
  is_active: boolean;
  created_at?: string;
}

export interface StaffAttendance {
  id: string;
  staff_id: string;
  attendance_date: string;
  check_in_time?: string;
  check_out_time?: string;
  status: 'present' | 'absent';
}

export interface StaffPayment {
  id: string;
  staff_id: string;
  month: string;
  amount: number;
  paid_at: string;
}

export interface StaffEarning {
  staff_id: string;
  staff_name: string;
  role: string;
  daily_rate: number;
  present_days: number;
  total_earned: number;
  is_paid: boolean;
  paid_at?: string;
  payment_id?: string;
  advance_amount?: number;
  net_amount?: number;
}