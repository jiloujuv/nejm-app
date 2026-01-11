
import React, { useState, useEffect, useRef } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  CalendarDays,
  Wallet,
  Menu,
  X,
  Bell,
  Clock,
  CheckCircle,
  AlertTriangle,
  MessageSquare,
  Smartphone,
  BarChart4,
  LineChart,
  Sparkles,
  ChevronDown,
  ShieldCheck,
  CreditCard,
  FileText,
  Coins,
  Settings
} from 'lucide-react';

import HomePage from './pages/HomePage';
import StudentsList from './pages/StudentsList';
import Attendance from './pages/Attendance';
import MonthlyAbsenceReport from './pages/MonthlyAbsenceReport';
import StaffCashRegistry from './pages/StaffCashRegistry';
import SchedulePage from './pages/SchedulePage';
import TeacherSchedulePage from './pages/TeacherSchedulePage';
import Payments from './pages/Payments';
import FinancialReports from './pages/FinancialReports';
import FinancialComparison from './pages/FinancialComparison';
import RevenueForecast from './pages/RevenueForecast';
import NotificationsPage from './pages/NotificationsPage';
import RegistrationForm from './components/RegistrationForm';
import Teachers from './pages/Teachers';
import TeacherEarnings from './pages/TeacherEarnings';
import StaffManagement from './pages/StaffManagement';
import StaffPayroll from './pages/StaffPayroll';
import CashManagement from './pages/CashManagement';
import CourseManagement from './pages/CourseManagement';
import TrainingCoursesList from './pages/TrainingCoursesList';
import DailyCollection from './pages/DailyCollection';
import PinGate from './components/PinGate';
import {
  Users2,
  Wallet2,
  Languages
} from 'lucide-react';
import {
  getNotifications,
  markNotificationAsRead,
  checkAndNotifyLatePayments,
  getUnreadNotificationsCount,
  getCurrentUserProfile,
  checkPermission,
  getUnpaidPayments,
  ensureDailyStaffAttendance,
  checkStaffPaymentWaitTimes
} from './services/supabaseServices';
import { NajmNotification, UserProfile } from './types';

const NavItem: React.FC<{ to: string, icon: React.ElementType, label: string, active: boolean, badge?: number, badgeColor?: string }> = ({ to, icon: Icon, label, active, badge, badgeColor = 'bg-danger' }) => (
  <Link
    to={to}
    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${active
      ? 'bg-najmPurple text-white shadow-lg shadow-najmPurple/30'
      : 'text-gray-500 hover:bg-najmPurple/10 hover:text-najmPurple'
      }`}
  >
    <div className="flex items-center gap-3">
      <Icon size={20} className={active ? 'text-white' : 'group-hover:scale-110 transition-transform'} />
      <span className="font-bold text-sm">{label}</span>
    </div>
    {badge !== undefined && badge > 0 && (
      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black min-w-[20px] text-center ${active ? 'bg-white text-najmPurple' : `${badgeColor} text-white`}`}>
        {badge}
      </span>
    )}
  </Link>
);

const SubNavItem: React.FC<{ to: string, label: string, active: boolean, icon?: React.ElementType }> = ({ to, label, active, icon: Icon }) => (
  <Link
    to={to}
    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 text-sm font-bold border-r-2 ${active
      ? 'bg-najmPurple/5 text-najmPurple border-najmPurple'
      : 'text-gray-400 border-transparent hover:text-gray-600 hover:bg-gray-50'
      }`}
  >
    {Icon ? <Icon size={16} /> : <div className="w-1 h-1 rounded-full bg-current" />}
    <span>{label}</span>
  </Link>
);

const Sidebar: React.FC<{ isOpen: boolean, toggle: () => void, unreadCount: number, unpaidCount: number, permissions: { viewFinance: boolean } }> = ({ isOpen, toggle, unreadCount, unpaidCount, permissions }) => {
  const location = useLocation();
  const [showFinanceMenu, setShowFinanceMenu] = useState(true);

  return (
    <aside className={`fixed inset-y-0 right-0 z-50 w-64 bg-white border-l border-gray-100 transition-transform duration-300 transform lg:translate-x-0 ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
      <div className="flex flex-col h-full p-6">
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.location.href = '#/'}>
            <div className="w-12 h-12 bg-najmPurple rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-najmPurple/20 group-hover:rotate-12 transition-transform">N</div>
            <h1 className="text-2xl font-black text-gray-800 tracking-tighter">Najm</h1>
          </div>
          <button onClick={toggle} className="lg:hidden text-gray-500 hover:text-najmPurple transition-colors"><X size={24} /></button>
        </div>
        <nav className="flex-1 flex flex-col gap-2 overflow-y-auto pr-2 custom-scrollbar">
          <NavItem to="/" icon={LayoutDashboard} label="الرئيسية" active={location.pathname === '/'} />
          <NavItem to="/register" icon={UserPlus} label="تسجيل طالب" active={location.pathname === '/register'} />
          <NavItem to="/students" icon={Users} label="قائمة الطلبة" active={location.pathname === '/students'} />

          <NavItem to="/payments" icon={CreditCard} label="مستحقات الدفع" active={location.pathname === '/payments'} badge={unpaidCount} />

          <NavItem to="/teachers" icon={GraduationCap} label="قائمة الأساتذة" active={location.pathname === '/teachers' || location.pathname.startsWith('/teacher-schedule')} />

          <NavItem to="/teacher-earnings" icon={Wallet} label="مستحقات الأساتذة" active={location.pathname === '/teacher-earnings'} />

          <NavItem to="/staff" icon={Users2} label="عمال المدرسة" active={location.pathname === '/staff'} />
          <NavItem to="/staff-payroll" icon={Wallet2} label="رواتب العمال" active={location.pathname === '/staff-payroll'} />
          <NavItem to="/staff-cash-registry" icon={Coins} label="سجل المداخيل والمخارج" active={location.pathname === '/staff-cash-registry'} />

          {/* قسم الحضور والغياب المحدث */}
          <div className="space-y-1 mt-2">
            <NavItem
              to="/attendance"
              icon={ClipboardCheck}
              label="الحضور والغياب"
              active={location.pathname === '/attendance'}
            />
            <NavItem
              to="/absence-report"
              icon={FileText}
              label="تقرير الغيابات"
              active={location.pathname === '/absence-report'}
            />
          </div>

          <div className="mt-4 px-4 py-2 border-t border-gray-50 pt-4">
            <button
              onClick={() => setShowFinanceMenu(!showFinanceMenu)}
              className="w-full flex items-center justify-between text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-najmPurple transition-colors"
            >
              <span className="flex items-center gap-2">
                <BarChart4 size={14} /> القسم المالي
              </span>
              <ChevronDown size={14} className={`transition-transform duration-300 ${showFinanceMenu ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {showFinanceMenu && (
            <div className="space-y-1 mt-2 animate-in slide-in-from-top-1 duration-300">
              <SubNavItem to="/reports" label="تقارير المداخيل" active={location.pathname === '/reports'} icon={LineChart} />
              <SubNavItem to="/comparison" label="مقارنة النمو" active={location.pathname === '/comparison'} icon={BarChart4} />
              <SubNavItem to="/forecast" label="توقعات ذكية" active={location.pathname === '/forecast'} icon={Sparkles} />
            </div>
          )}

          <div className="mt-4 px-4 py-2">
            <h3 className="text-[10px] font-black text-gray-300 uppercase tracking-widest flex items-center gap-2">
              <CalendarDays size={14} /> التوزيع الزمني للطور
            </h3>
          </div>
          <div className="space-y-1 mb-4">
            <SubNavItem to="/schedule/PRIMARY" label="جدول الطور الابتدائي" active={location.pathname === '/schedule/PRIMARY'} />
            <SubNavItem to="/schedule/MIDDLE" label="جدول الطور المتوسط" active={location.pathname === '/schedule/MIDDLE'} />
            <SubNavItem to="/schedule/SECONDARY" label="جدول الطور الثانوي" active={location.pathname === '/schedule/SECONDARY'} />
            <SubNavItem to="/schedule/CONVERSATION" icon={Languages} label="جدول لغات المحادثة" active={location.pathname === '/schedule/CONVERSATION'} />
          </div>

          <NavItem to="/cash" icon={Coins} label="المداخيل والمخارج" active={location.pathname === '/cash'} />
          <NavItem to="/daily-collection" icon={CheckCircle} label="التحصيل اليومي" active={location.pathname === '/daily-collection'} />
          <NavItem to="/course-management" icon={Settings} label="إدارة الدورات" active={location.pathname === '/course-management'} />
          <NavItem to="/notifications" icon={Bell} label="الإشعارات" active={location.pathname === '/notifications'} badge={unreadCount} />
        </nav>
      </div>
    </aside>
  );
};

const Header: React.FC<{ toggleSidebar: () => void, unreadCount: number, user: UserProfile | null }> = ({ toggleSidebar, unreadCount, user }) => {
  const [notifications, setNotifications] = useState<NajmNotification[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifs = async () => {
    const data = await getNotifications();
    setNotifications(data.slice(0, 5));
  };

  useEffect(() => {
    fetchNotifs();
    const handleUpdate = () => fetchNotifs();
    window.addEventListener('najm_notification_update', handleUpdate);
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setShowDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('najm_notification_update', handleUpdate);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <header className="h-20 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-40">
      <button onClick={toggleSidebar} className="lg:hidden text-gray-500 p-2"><Menu size={24} /></button>
      <div className="flex-1 lg:flex hidden"><h2 className="text-xl font-black text-gray-800">نظام Najm الذكي</h2></div>
      <div className="flex items-center gap-4 relative">
        <button onClick={() => setShowDropdown(!showDropdown)} className="relative p-3 bg-gray-50 text-gray-400 hover:text-najmPurple hover:shadow-inner rounded-2xl transition-all">
          <Bell size={20} />
          {unreadCount > 0 && <span className="absolute top-0 right-0 w-5 h-5 bg-danger text-white text-[9px] font-black rounded-full border-2 border-white flex items-center justify-center animate-bounce">{unreadCount}</span>}
        </button>

        {showDropdown && (
          <div ref={dropdownRef} className="absolute left-0 top-full mt-2 w-80 bg-white border border-gray-100 shadow-2xl rounded-3xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
            <div className="p-5 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <span className="font-black text-sm text-gray-700">آخر التنبيهات</span>
              <Link to="/notifications" onClick={() => setShowDropdown(false)} className="text-[10px] font-black text-najmPurple bg-najmPurple/10 px-3 py-1.5 rounded-xl">عرض الكل</Link>
            </div>
            <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-gray-400 text-xs font-bold">لا توجد إشعارات حالياً</div>
              ) : (
                notifications.map((n: NajmNotification) => (
                  <div key={n.id} onClick={async () => { await markNotificationAsRead(n.id); setShowDropdown(false); }} className={`p-4 border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer ${!n.is_read ? 'bg-najmPurple/5' : ''}`}>
                    <div className="flex gap-3">
                      <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${n.type === 'PAYMENT_DELAY' ? 'bg-danger/10 text-danger' : n.type === 'PAYMENT_REMINDER' ? 'bg-najmOrange/10 text-najmOrange' : 'bg-success/10 text-success'}`}>
                        {n.type === 'PAYMENT_DELAY' ? <AlertTriangle size={16} /> : n.type === 'PAYMENT_REMINDER' ? <Clock size={16} /> : <CheckCircle size={16} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-black text-gray-800 leading-snug line-clamp-2">{n.message}</p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-[9px] text-gray-400 font-bold flex items-center gap-1"><Clock size={10} /> {new Date(n.created_at).toLocaleTimeString('ar-DZ')}</span>
                          {n.sent_via && <span className="text-[8px] font-black text-gray-300 flex items-center gap-1 uppercase"><MessageSquare size={10} /> {n.sent_via}</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        <div className="flex items-center gap-3 pl-2 border-r pr-4">
          <div className="text-left">
            <p className="text-xs font-black text-gray-800">{user?.full_name || 'Admin'}</p>
            <div className="flex items-center gap-1 text-[9px] text-gray-400 font-bold">
              <ShieldCheck size={10} className="text-success" /> {user?.role === 'ADMIN' ? 'مدير كامل' : user?.role === 'FINANCE' ? 'مسؤول مالي' : 'موظف'}
            </div>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-najmPurple flex items-center justify-center text-white font-black text-sm shadow-lg shadow-najmPurple/20">
            {user?.full_name[0] || 'A'}
          </div>
        </div>
      </div>
    </header>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unpaidCount, setUnpaidCount] = useState(0);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [permissions, setPermissions] = useState({ viewFinance: false });

  const fetchAuth = async () => {
    const profile = await getCurrentUserProfile();
    setUser(profile);
    const viewFinance = await checkPermission('VIEW_REPORTS');
    setPermissions({ viewFinance });
  };

  const fetchGlobalStats = async () => {
    const [uCount, pUnpaid] = await Promise.all([
      getUnreadNotificationsCount(),
      getUnpaidPayments()
    ]);
    setUnreadCount(uCount);
    setUnpaidCount(pUnpaid.length);
  };

  useEffect(() => {
    fetchAuth();
    fetchGlobalStats();
    checkAndNotifyLatePayments();

    // Automatically ensure daily attendance is recorded globally
    ensureDailyStaffAttendance();

    // Check for staff payment reminders globally
    checkStaffPaymentWaitTimes();

    const handleUpdate = () => {
      console.log("Najm: UI Synchronizing Data...");
      fetchGlobalStats();
    };

    window.addEventListener('najm_notification_update', handleUpdate);
    window.addEventListener('najm_payment_update', handleUpdate);
    window.addEventListener('najm_attendance_update', handleUpdate);

    return () => {
      window.removeEventListener('najm_notification_update', handleUpdate);
      window.removeEventListener('najm_payment_update', handleUpdate);
      window.removeEventListener('najm_attendance_update', handleUpdate);
    };
  }, []);

  return (
    <div className="min-h-screen bg-najmBg flex overflow-x-hidden">
      <Sidebar
        isOpen={sidebarOpen}
        toggle={() => setSidebarOpen(false)}
        unreadCount={unreadCount}
        unpaidCount={unpaidCount}
        permissions={permissions}
      />
      <div className="flex-1 flex flex-col lg:mr-64 transition-all duration-300">
        <Header toggleSidebar={() => setSidebarOpen(!sidebarOpen)} unreadCount={unreadCount} user={user} />
        <main className="p-4 md:p-8 flex-1">{children}</main>
        <footer className="p-8 text-center text-gray-400 text-xs font-bold border-t border-gray-100 bg-white/30">
          &copy; {new Date().getFullYear()} Najm School Management System. مطور بكل ❤️ من أجل تعليم أفضل.
        </footer>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<RegistrationForm />} />
          <Route path="/students" element={<StudentsList />} />
          <Route path="/teachers" element={<Teachers />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/absence-report" element={<MonthlyAbsenceReport />} />
          <Route path="/schedule/:category?" element={<SchedulePage />} />
          <Route path="/teacher-schedule/:teacherId" element={<TeacherSchedulePage />} />
          <Route path="/payments" element={<Payments />} />
          <Route path="/reports" element={<PinGate><FinancialReports /></PinGate>} />
          <Route path="/comparison" element={<PinGate><FinancialComparison /></PinGate>} />
          <Route path="/forecast" element={<PinGate><RevenueForecast /></PinGate>} />
          <Route path="/teacher-earnings" element={<TeacherEarnings />} />
          <Route path="/staff" element={<PinGate><StaffManagement /></PinGate>} />
          <Route path="/staff-payroll" element={<PinGate><StaffPayroll /></PinGate>} />
          <Route path="/staff-cash-registry" element={<StaffCashRegistry />} />
          <Route path="/cash" element={<PinGate><CashManagement /></PinGate>} />
          <Route path="/daily-collection" element={<PinGate><DailyCollection /></PinGate>} />
          <Route path="/course-management" element={<CourseManagement />} />
          <Route path="/training-courses" element={<TrainingCoursesList />} />
          <Route path="/notifications" element={<NotificationsPage />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
