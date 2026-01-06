
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  AlertCircle,
  UserPlus,
  ClipboardCheck,
  CalendarDays,
  Wallet,
  Languages,
  BookOpen,
  TrendingUp,
  CreditCard
} from 'lucide-react';
import { getStudents, getTeachers, getSchedules, getFinancialSummary } from '../services/supabaseServices';

const StatCard: React.FC<{ icon: React.ElementType, label: string, value: string | number, color: string, subValue?: string }> = ({ icon: Icon, label, value, color, subValue }) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-50 flex items-center gap-5 transition-all hover:scale-[1.02] hover:shadow-md">
    <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${color} text-white shadow-lg`}>
      <Icon size={28} />
    </div>
    <div>
      <p className="text-gray-500 text-[10px] font-black uppercase tracking-widest">{label}</p>
      <h3 className="text-2xl font-black text-gray-800 mt-1">{value}</h3>
      {subValue && <p className="text-[9px] text-gray-400 font-bold mt-0.5">{subValue}</p>}
    </div>
  </div>
);

const HomePage: React.FC = () => {
  const [stats, setStats] = useState({
    students: 0,
    supportStudents: 0,
    convStudents: 0,
    teachers: 0,
    totalSessions: 0,
    unpaid: 0,
    totalIncome: 0,
    remainingAmount: 0
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [students, teachers, schedules, financial] = await Promise.all([
          getStudents(),
          getTeachers(),
          getSchedules(),
          getFinancialSummary()
        ]);

        setStats({
          students: students.length,
          supportStudents: students.filter(s => s.subjects?.some(sub => sub.registration_type === 'SUPPORT_LESSONS')).length,
          convStudents: students.filter(s => s.subjects?.some(sub => sub.registration_type === 'CONVERSATION')).length,
          teachers: teachers.length,
          totalSessions: schedules.length,
          unpaid: financial.late_students_count,
          totalIncome: financial.total_income,
          remainingAmount: financial.total_unpaid
        });
      } catch (error) {
        console.error("Error loading home stats:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <div className="flex justify-center items-center h-64"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-najmPurple"></div></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-black text-gray-800 tracking-tight">مركز Najm التعليمي</h1>
          <p className="text-gray-500 font-bold">نظام إدارة دروس الدعم والمحادثة المتكامل</p>
        </div>
        <button onClick={() => navigate('/register')} className="bg-najmPurple text-white px-8 py-4 rounded-[1.5rem] font-black flex items-center gap-3 shadow-xl shadow-najmPurple/20 hover:scale-105 active:scale-95 transition-all">
          <UserPlus size={20} /> تسجيل طالب جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard icon={TrendingUp} label="مداخيل الشهر" value={`${stats.totalIncome.toLocaleString()} دج`} color="bg-najmPurple" subValue="إجمالي التحصيل الفعلي" />
        <StatCard icon={AlertCircle} label="ديون معلقة" value={`${stats.remainingAmount.toLocaleString()} دج`} color="bg-danger" subValue={`لـ ${stats.unpaid} طالب متأخر`} />
        <StatCard icon={Users} label="إجمالي الطلبة" value={stats.students} color="bg-najmOrange" subValue="طلاب نشطون في المركز" />
        <StatCard icon={CalendarDays} label="حصص الأسبوع" value={stats.totalSessions} color="bg-success" subValue="جلسات تعليمية مجدولة" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-2 bg-najmPurple h-full"></div>
          <h2 className="text-xl font-black text-gray-800 mb-8 flex items-center gap-3">
            <ClipboardCheck className="text-najmPurple" /> اختصارات الوصول السريع
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              { to: '/students', icon: Users, label: 'قائمة الطلاب', color: 'hover:bg-purple-50 text-purple-600 border-purple-100' },
              { to: '/attendance', icon: ClipboardCheck, label: 'تسجيل الحضور', color: 'hover:bg-orange-50 text-orange-600 border-orange-100' },
              { to: '/schedule', icon: CalendarDays, label: 'التوزيع الزمني', color: 'hover:bg-green-50 text-green-600 border-green-100' },
              { to: '/payments', icon: Wallet, label: 'متابعة الديون', color: 'hover:bg-red-50 text-red-600 border-red-100' },
            ].map((item, idx) => (
              <button
                key={idx}
                onClick={() => navigate(item.to)}
                className={`flex items-center gap-5 p-6 rounded-[2rem] border transition-all ${item.color} font-black shadow-sm group`}
              >
                <div className="p-3 bg-white rounded-2xl shadow-sm group-hover:scale-110 transition-transform">
                  <item.icon size={28} />
                </div>
                <span className="text-lg">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-najmPurple to-[#4a2472] p-10 rounded-[2.5rem] text-white shadow-2xl flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-700"></div>
          <div className="relative z-10">
            <h2 className="text-2xl font-black mb-2">إحصائيات الطاقم</h2>
            <p className="text-white/60 text-xs font-bold uppercase tracking-widest">Najm Academy Force</p>
            <div className="mt-10 flex items-baseline gap-2">
              <span className="text-6xl font-black">{stats.teachers}</span>
              <span className="text-xl font-bold opacity-60">أستاذ</span>
            </div>
            <p className="mt-4 text-white/80 font-bold leading-relaxed">أفضل الكفاءات التعليمية في تخصصات الدعم واللغات الأجنبية.</p>
          </div>
          <div className="mt-10 pt-10 border-t border-white/10 flex justify-between items-end relative z-10">
            <div className="text-[10px] font-black opacity-40 uppercase tracking-widest">System Operational</div>
            <div className="bg-success/20 text-success border border-success/30 px-4 py-1.5 rounded-full text-[10px] font-black uppercase flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse"></div> نشط
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
