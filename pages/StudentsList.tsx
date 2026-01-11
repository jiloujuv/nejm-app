
import React, { useState, useEffect } from 'react';
import {
  Search,
  Edit2,
  Trash2,
  Phone,
  Filter,
  AlertCircle,
  Languages,
  GraduationCap,
  Calendar,
  Wallet,
  X,
  Save,
  CheckCircle2,
  BookOpen,
  AlertTriangle,
  Users,
  Eye,
  MapPin
} from 'lucide-react';
import {
  getStudents,
  deleteStudent,
  updateStudentSubject,
  updateStudent,
  markPaymentAsPaid,
  getTeachers,
  getStaff,
  getAvailableCourses
} from '../services/supabaseServices';
import { Student, StudentSubject, Teacher, Staff, Course, ACADEMIC_MAP, PHASE_SUBJECTS, SUPPORT_SUBJECTS, CONVERSATION_LANGUAGES, CONVERSATION_LEVELS, Phase, Level, ConversationGroup, Language } from '../types';

const SubjectCard: React.FC<{
  sub: StudentSubject;
  onEdit: (sub: StudentSubject) => void;
  onPay: (sub: StudentSubject, title: string) => void;
  onDelete: (id: string) => void;
}> = ({ sub, onEdit, onPay, onDelete }) => {
  const isSupport = sub.registration_type === 'SUPPORT_LESSONS';
  const progress = (sub.monthly_sessions_used / sub.monthly_sessions_limit) * 100;

  return (
    <div className="flex flex-col gap-2 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm group hover:border-najmPurple/20 transition-all animate-in zoom-in-95">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg ${sub.registration_type === 'SUPPORT_LESSONS' ? 'bg-najmPurple/10 text-najmPurple' : sub.registration_type === 'CONVERSATION' ? 'bg-najmOrange/10 text-najmOrange' : 'bg-success/10 text-success'}`}>
            {sub.registration_type === 'SUPPORT_LESSONS' ? <GraduationCap size={16} /> : sub.registration_type === 'CONVERSATION' ? <Languages size={16} /> : <BookOpen size={16} />}
          </div>
          <div>
            <span className="text-xs font-black block leading-none">{sub.subject_name}</span>
            <span className="text-[10px] text-gray-400 font-bold">{sub.teacher?.full_name || 'بدون أستاذ'}</span>
          </div>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onPay(sub, `دفع: ${sub.subject_name}`)} className="p-1.5 text-najmPurple hover:bg-najmPurple/5 rounded-lg" title="تعديل الدفع"><Wallet size={14} /></button>
          <button onClick={() => onEdit(sub)} className="p-1.5 text-gray-400 hover:text-najmPurple hover:bg-najmPurple/5 rounded-lg" title="تعديل المادة"><Edit2 size={14} /></button>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-bold">
          <span className={`${sub.payment_status === 'PAID' ? 'text-success' : 'text-danger'}`}>
            {sub.payment_status === 'PAID' ? 'خالص ✅' : `مستحق (${sub.total_amount - (sub.discount_amount || 0) - sub.paid_amount})`}
          </span>
          <span className="text-gray-400">{sub.monthly_sessions_used} / {sub.monthly_sessions_limit} حصص</span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div className={`h-full transition-all ${progress >= 100 ? 'bg-danger' : 'bg-success'}`} style={{ width: `${Math.min(progress, 100)}%` }}></div>
        </div>
      </div>

      <div className="text-[9px] text-gray-400 font-bold flex justify-between border-t border-gray-50 pt-2">
        <span>{sub.phase ? sub.phase : (sub.registration_type === 'TRAINING_COURSE' ? (sub.group_name || 'دورة تكوينية') : (sub.conversation_group === 'KIDS' ? 'صغار' : 'كبار'))}</span>
        {sub.school_year && <span>{sub.school_year}</span>}
        {sub.level && <span>Lvl: {sub.level}</span>}
      </div>
    </div>
  );
};

const StudentsList: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'SUPPORT' | 'CONVERSATION' | 'TRAINING'>('ALL');

  // Filtering states
  const [selectedPhase, setSelectedPhase] = useState<Phase | 'ALL'>('ALL');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedLanguage, setSelectedLanguage] = useState<Language | 'ALL'>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedLevel, setSelectedLevel] = useState<Level | 'ALL'>('ALL');
  const [selectedTrainingCourse, setSelectedTrainingCourse] = useState<string>('ALL');

  // Modal states
  const [editModal, setEditModal] = useState<{ open: boolean; subject: StudentSubject | null }>({ open: false, subject: null });
  const [payModal, setPayModal] = useState<{ open: boolean; subjects: StudentSubject[]; title: string }>({ open: false, subjects: [], title: '' });
  const [editStudentModal, setEditStudentModal] = useState<{ open: boolean; student: Student | null }>({ open: false, student: null });
  const [viewStudentModal, setViewStudentModal] = useState<{ open: boolean; student: Student | null }>({ open: false, student: null });
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; studentId: string | null; studentName: string }>({ open: false, studentId: null, studentName: '' });

  const fetchData = async () => {
    setLoading(true);
    const [sData, tData, cData] = await Promise.all([
      getStudents(),
      getTeachers(),
      getAvailableCourses('TRAINING_COURSE')
    ]);
    setStudents(sData);
    setTeachers(tData);
    setAvailableCourses(cData);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleConfirmDelete = async () => {
    if (!deleteConfirm.studentId) return;
    try {
      const success = await deleteStudent(deleteConfirm.studentId);
      if (success) {
        setStudents(prev => prev.filter(s => s.id !== deleteConfirm.studentId));
        setDeleteConfirm({ open: false, studentId: null, studentName: '' });
        alert('تم حذف الطالب وجميع بياناته بنجاح');
      }
    } catch (error: any) {
      alert(`فشل الحذف: ${error.message || 'خطأ غير معروف'}`);
    }
  };


  // Stats Calculation
  const stats = {
    total: students.length,
    support: students.filter(s => s.subjects?.some(sub => sub.registration_type === 'SUPPORT_LESSONS')).length,
    conversation: students.filter(s => s.subjects?.some(sub => sub.registration_type === 'CONVERSATION')).length,
    training: students.filter(s => s.subjects?.some(sub => sub.registration_type === 'TRAINING_COURSE')).length,
    unpaid: students.filter(s => s.subjects?.some(sub => sub.payment_status !== 'PAID')).length
  };

  // Filtering Logic
  const filteredStudents = students.filter(s => {
    const fullName = (s.full_name || '').toLowerCase();
    const matchesSearch = fullName.includes(searchTerm.toLowerCase()) || s.phone.includes(searchTerm);

    if (!matchesSearch) return false;

    // Filter by Tab
    if (activeTab === 'SUPPORT') {
      const supportSubjects = s.subjects?.filter(sub => sub.registration_type === 'SUPPORT_LESSONS') || [];
      if (supportSubjects.length === 0) return false;

      if (selectedPhase !== 'ALL' && !supportSubjects.some(sub => sub.phase === selectedPhase)) return false;
      if (selectedYear !== 'ALL' && !supportSubjects.some(sub => sub.school_year === selectedYear)) return false;
      if (selectedSubject !== 'ALL' && !supportSubjects.some(sub => sub.subject_name === selectedSubject)) return false;
    } else if (activeTab === 'CONVERSATION') {
      const convSubjects = s.subjects?.filter(sub => sub.registration_type === 'CONVERSATION') || [];
      if (convSubjects.length === 0) return false;

      if (selectedLanguage !== 'ALL' && !convSubjects.some(sub => sub.language === selectedLanguage)) return false;
      if (selectedLevel !== 'ALL' && !convSubjects.some(sub => sub.level === selectedLevel)) return false;
    } else if (activeTab === 'TRAINING') {
      const trainingSubjects = s.subjects?.filter(sub => sub.registration_type === 'TRAINING_COURSE') || [];
      if (trainingSubjects.length === 0) return false;

      if (selectedTrainingCourse !== 'ALL' && !trainingSubjects.some(sub => sub.subject_name === selectedTrainingCourse)) return false;
    }

    return true;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20 max-w-[1400px] mx-auto">
      {/* 1. Header & Quick Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-1 bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <h1 className="text-2xl font-black text-gray-800">قائمة الطلبة</h1>
          <p className="text-gray-400 text-sm font-bold mt-1">إدارة الملفات والفلترة المتقدمة</p>
        </div>

        <div className="grid grid-cols-3 lg:col-span-3 gap-4">
          <div className="bg-najmPurple/5 p-4 rounded-3xl border border-najmPurple/10 flex items-center gap-4">
            <div className="w-12 h-12 bg-najmPurple text-white rounded-2xl flex items-center justify-center shadow-lg shadow-najmPurple/20">
              <Users size={24} />
            </div>
            <div>
              <p className="text-[10px] font-black text-najmPurple/60 uppercase">إجمالي الطلبة</p>
              <h4 className="text-xl font-black text-najmPurple">{stats.total}</h4>
            </div>
          </div>
          <div className="bg-success/5 p-4 rounded-3xl border border-success/10 flex items-center gap-4">
            <div className="w-12 h-12 bg-success text-white rounded-2xl flex items-center justify-center shadow-lg shadow-success/20">
              <GraduationCap size={24} />
            </div>
            <div>
              <p className="text-[10px] font-black text-success/60 uppercase">دروس الدعم</p>
              <h4 className="text-xl font-black text-success">{stats.support}</h4>
            </div>
          </div>
          <div className="bg-najmOrange/5 p-4 rounded-3xl border border-najmOrange/10 flex items-center gap-4">
            <div className="w-12 h-12 bg-najmOrange text-white rounded-2xl flex items-center justify-center shadow-lg shadow-najmOrange/20">
              <Languages size={24} />
            </div>
            <div>
              <p className="text-[10px] font-black text-najmOrange/60 uppercase">المحادثة</p>
              <h4 className="text-xl font-black text-najmOrange">{stats.conversation}</h4>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Controls: Tabs, Search & Filters */}
      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 space-y-6">
        <div className="flex flex-col xl:flex-row justify-between gap-6">
          {/* Main Tabs */}
          <div className="flex bg-gray-100 p-1.5 rounded-2xl w-fit">
            <button onClick={() => setActiveTab('ALL')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'ALL' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>الكل</button>
            <button onClick={() => setActiveTab('SUPPORT')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'SUPPORT' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>دروس الدعم</button>
            <button onClick={() => setActiveTab('CONVERSATION')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'CONVERSATION' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>المحادثة</button>
            <button onClick={() => setActiveTab('TRAINING')} className={`px-8 py-2.5 rounded-xl font-black text-sm transition-all ${activeTab === 'TRAINING' ? 'bg-white text-najmPurple shadow-md' : 'text-gray-500 hover:text-gray-700'}`}>الدورات</button>
          </div>

          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="بحث بالاسم، اللقب، أو رقم الهاتف..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-12 pl-6 py-3.5 bg-gray-50 border border-transparent rounded-2xl focus:bg-white focus:ring-4 focus:ring-najmPurple/5 focus:border-najmPurple/20 outline-none font-bold transition-all"
            />
          </div>
        </div>

        {/* Sub-Filters (Contextual) */}
        {(activeTab === 'SUPPORT' || activeTab === 'CONVERSATION' || activeTab === 'TRAINING') && (
          <div className="flex flex-wrap gap-4 pt-4 border-t border-gray-50 animate-in slide-in-from-top-4">
            <div className="flex items-center gap-2 text-gray-400 font-bold text-sm ml-4">
              <Filter size={16} /> تصفية متقدمة:
            </div>

            {activeTab === 'SUPPORT' && (
              <>
                <select value={selectedPhase} onChange={e => setSelectedPhase(e.target.value as any)} className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-black outline-none focus:border-najmPurple">
                  <option value="ALL">كل الأطوار</option>
                  <option value="PRIMARY">ابتدائي</option>
                  <option value="MIDDLE">متوسط</option>
                  <option value="SECONDARY">ثانوي</option>
                </select>
                <select value={selectedYear} onChange={e => setSelectedYear(e.target.value)} className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-black outline-none focus:border-najmPurple">
                  <option value="ALL">كل السنوات</option>
                  {selectedPhase !== 'ALL' && ACADEMIC_MAP[selectedPhase as Phase].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
                <select value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)} className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-black outline-none focus:border-najmPurple">
                  <option value="ALL">كل المواد</option>
                  {(selectedPhase !== 'ALL' ? PHASE_SUBJECTS[selectedPhase as Phase] : SUPPORT_SUBJECTS).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </>
            )}

            {activeTab === 'CONVERSATION' && (
              <>
                <select value={selectedLanguage} onChange={e => setSelectedLanguage(e.target.value as any)} className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-black outline-none focus:border-najmPurple">
                  <option value="ALL">كل اللغات</option>
                  {CONVERSATION_LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
                <select value={selectedLevel} onChange={e => setSelectedLevel(e.target.value as any)} className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-black outline-none focus:border-najmPurple">
                  <option value="ALL">كل المستويات</option>
                  {CONVERSATION_LEVELS.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                </select>
              </>
            )}

            {activeTab === 'TRAINING' && (
              <>
                <select value={selectedTrainingCourse} onChange={e => setSelectedTrainingCourse(e.target.value)} className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl text-xs font-black outline-none focus:border-najmPurple">
                  <option value="ALL">كل الدورات التكوينية</option>
                  {availableCourses.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </>
            )}
          </div>
        )}
      </div>

      {/* 3. Students Table */}
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="px-8 py-6 text-xs font-black text-gray-400 uppercase tracking-wider">الطالب</th>
                <th className="px-8 py-6 text-xs font-black text-gray-400 uppercase tracking-wider">رقم الهاتف</th>
                <th className="px-8 py-6 text-xs font-black text-gray-400 uppercase tracking-wider">المواد المسجلة</th>
                <th className="px-8 py-6 text-xs font-black text-gray-400 uppercase tracking-wider text-center">الحالة المالية</th>
                <th className="px-8 py-6 text-xs font-black text-gray-400 uppercase tracking-wider text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={5} className="px-8 py-20 text-center text-gray-400 font-bold animate-pulse">جاري تحميل قائمة الطلبة...</td></tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-32 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-4">
                      <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center">
                        <Users size={40} className="text-gray-200" />
                      </div>
                      <p className="text-xl font-black">لا يوجد نتائج تطابق بحثك</p>
                      <button onClick={() => { setSearchTerm(''); setActiveTab('ALL'); setSelectedPhase('ALL'); setSelectedYear('ALL'); setSelectedSubject('ALL'); setSelectedLanguage('ALL'); setSelectedLevel('ALL'); setSelectedTrainingCourse('ALL'); }} className="text-najmPurple font-bold hover:underline">إعادة ضبط الفلاتر</button>
                    </div>
                  </td>
                </tr>
              ) : filteredStudents.map((s) => (
                <tr key={s.id} className="group hover:bg-gray-50/50 transition-colors">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-najmPurple/10 text-najmPurple flex items-center justify-center font-black text-lg">
                        {s.full_name ? s.full_name[0] : '?'}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-black text-gray-800">{s.full_name}</span>
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">ID: {s.id.slice(-6)}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-sm font-bold text-gray-600 flex items-center gap-2">
                      <Phone size={14} className="text-gray-300" /> {s.phone}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex flex-wrap gap-1.5 max-w-xs">
                      {s.subjects?.map(sub => (
                        <div key={sub.id} className={`px-3 py-1 rounded-lg text-[9px] font-black border flex items-center gap-1.5 ${sub.registration_type === 'SUPPORT_LESSONS' ? 'bg-najmPurple/5 text-najmPurple border-najmPurple/10' : sub.registration_type === 'CONVERSATION' ? 'bg-najmOrange/5 text-najmOrange border-najmOrange/10' : 'bg-success/5 text-success border-success/10'}`}>
                          {sub.subject_name} {sub.group_name && <span className="text-[8px] opacity-70">({sub.group_name})</span>}
                          <button onClick={() => setPayModal({ open: true, subjects: [sub], title: `دفع: ${sub.subject_name} (${s.full_name})` })} className="hover:scale-110 transition-transform"><Wallet size={10} /></button>
                          <button onClick={() => setEditModal({ open: true, subject: sub })} className="hover:scale-110 transition-transform"><Edit2 size={10} /></button>
                        </div>
                      ))}
                      {(!s.subjects || s.subjects.length === 0) && <span className="text-[10px] text-gray-300 font-bold">بدون مواد</span>}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col items-center gap-1">
                      {(() => {
                        const unpaidSubs = s.subjects?.filter(sub => sub.payment_status !== 'PAID') || [];
                        const unpaidCount = unpaidSubs.length;
                        const totalDebt = unpaidSubs.reduce((acc, sub) => acc + (sub.total_amount - (sub.discount_amount || 0) - sub.paid_amount), 0);

                        if (unpaidCount > 0) {
                          return (
                            <>
                              <span className="flex items-center gap-1.5 px-3 py-1 bg-danger/5 text-danger border border-danger/10 rounded-full text-[10px] font-black">
                                <AlertCircle size={10} /> غير خالص ({unpaidCount} {(unpaidCount === 1) ? 'مادة' : 'مواد'})
                              </span>
                              <span className="text-[10px] font-black text-gray-500">المستحق: {totalDebt.toLocaleString()} دج</span>
                            </>
                          );
                        } else {
                          return (
                            <span className="flex items-center gap-1.5 px-3 py-1 bg-success/5 text-success border border-success/10 rounded-full text-[10px] font-black">
                              <CheckCircle2 size={10} /> خالص
                            </span>
                          );
                        }
                      })()}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => {
                          const unpaidSubs = s.subjects?.filter(sub => sub.payment_status !== 'PAID') || [];
                          if (unpaidSubs.length > 0) {
                            setPayModal({
                              open: true,
                              subjects: unpaidSubs,
                              title: `دفع كلي: ${s.full_name}`
                            });
                          } else {
                            alert('هذا الطالب مسدد لجميع المواد حالياً');
                          }
                        }}
                        className="p-2 text-najmPurple hover:bg-najmPurple/5 rounded-xl transition-colors"
                        title="إدارة الدفع"
                      >
                        <Wallet size={20} />
                      </button>
                      <button
                        onClick={() => setViewStudentModal({ open: true, student: s })}
                        className="p-2 text-gray-300 hover:text-najmPurple hover:bg-najmPurple/5 rounded-xl transition-colors"
                        title="عرض تفاصيل الطالب"
                      >
                        <Eye size={20} />
                      </button>
                      <button
                        onClick={() => setEditStudentModal({ open: true, student: s })}
                        className="p-2 text-gray-300 hover:text-najmPurple hover:bg-najmPurple/5 rounded-xl transition-colors"
                        title="تعديل بيانات الطالب"
                      >
                        <Edit2 size={20} />
                      </button>
                      <button
                        onClick={() => setDeleteConfirm({ open: true, studentId: s.id, studentName: s.full_name || 'طالب غير معروف' })}
                        className="p-2 text-gray-300 hover:text-danger hover:bg-danger/5 rounded-xl transition-colors"
                        title="حذف الطالب"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals from existing code */}
      {deleteConfirm.open && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 text-center space-y-6">
              <div className="w-20 h-20 bg-danger/10 text-danger rounded-full flex items-center justify-center mx-auto animate-bounce">
                <AlertTriangle size={40} />
              </div>
              <div>
                <h3 className="text-2xl font-black text-gray-800">تأكيد حذف الطالب</h3>
                <p className="text-gray-500 mt-2 font-bold">هل أنت متأكد من حذف <span className="text-danger">"{deleteConfirm.studentName}"</span>؟</p>
                <p className="text-xs text-gray-400 mt-4 leading-relaxed">هذا الإجراء سيقوم بحذف جميع البيانات المرتبطة (المواد، الحصص، المدفوعات، سجل الحضور) بشكل نهائي.</p>
              </div>
              <div className="flex gap-4 pt-4">
                <button onClick={() => setDeleteConfirm({ open: false, studentId: null, studentName: '' })} className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black hover:bg-gray-200 transition-all">إلغاء</button>
                <button onClick={handleConfirmDelete} className="flex-1 py-4 bg-danger text-white rounded-2xl font-black shadow-xl shadow-danger/30 hover:scale-105 transition-all">نعم، احذف الطالب</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editModal.open && editModal.subject && (
        <EditSubjectModal
          subject={editModal.subject}
          teachers={teachers}
          onClose={() => setEditModal({ open: false, subject: null })}
          onSave={fetchData}
        />
      )}

      {editStudentModal.open && editStudentModal.student && (
        <EditStudentModal
          student={editStudentModal.student}
          onClose={() => setEditStudentModal({ open: false, student: null })}
          onSave={fetchData}
        />
      )}

      {payModal.open && payModal.subjects.length > 0 && (
        <QuickPayModal
          subjects={payModal.subjects}
          title={payModal.title}
          onClose={() => setPayModal({ open: false, subjects: [], title: '' })}
          onSave={fetchData}
        />
      )}

      {viewStudentModal.open && viewStudentModal.student && (
        <StudentDetailsModal
          student={viewStudentModal.student}
          onClose={() => setViewStudentModal({ open: false, student: null })}
        />
      )}
    </div>
  );
};

// --- Sub-Components ---

const EditSubjectModal: React.FC<{
  subject: StudentSubject;
  teachers: Teacher[];
  onClose: () => void;
  onSave: () => void;
}> = ({ subject, teachers, onClose, onSave }) => {
  const [formData, setFormData] = useState<Partial<StudentSubject>>({ ...subject });
  const [loading, setLoading] = useState(false);

  const filteredTeachers = teachers.filter(t => {
    if (subject.registration_type === 'SUPPORT_LESSONS') {
      return t.expertise_subjects.includes(subject.subject_name) && t.expertise_phases.includes(formData.phase!);
    } else if (subject.registration_type === 'CONVERSATION') {
      return t.expertise_languages.includes(subject.subject_name as Language);
    } else {
      // Training Courses
      return t.expertise_training_courses?.includes(subject.subject_name);
    }
  });

  const handleSave = async () => {
    setLoading(true);
    try {
      // 1. Sanitize data: Remove joined objects (teacher, student) that aren't real columns
      const { teacher, student, ...actualColumns } = formData as any;

      // 2. Auto-calculate status based on amounts (considering discount)
      const effectiveTotal = (actualColumns.total_amount || 0) - (actualColumns.discount_amount || 0);

      if ((actualColumns.paid_amount || 0) >= effectiveTotal) {
        actualColumns.payment_status = 'PAID';
      } else if ((actualColumns.paid_amount || 0) > 0) {
        actualColumns.payment_status = 'PARTIAL';
      } else {
        actualColumns.payment_status = 'UNPAID';
      }

      const success = await updateStudentSubject(subject.id, actualColumns);
      if (success) {
        alert('تم تحديث بيانات المادة بنجاح');
        onSave();
        onClose();
      }
    } catch (err: any) {
      alert(`فشل التحديث: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95">
        <div className="bg-najmPurple p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl"><Edit2 size={20} /></div>
            <h3 className="text-xl font-black">تعديل: {subject.subject_name}</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl"><X size={24} /></button>
        </div>
        <div className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-black text-gray-500 uppercase">الطور التعليمي</label>
              <select value={formData.phase} onChange={e => setFormData({ ...formData, phase: e.target.value as Phase })} className="w-full px-4 py-2 bg-gray-50 border rounded-xl font-bold outline-none">
                <option value="PRIMARY">ابتدائي</option><option value="MIDDLE">متوسط</option><option value="SECONDARY">ثانوي</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-gray-500 uppercase">السنة</label>
              <select value={formData.school_year} onChange={e => setFormData({ ...formData, school_year: e.target.value })} className="w-full px-4 py-2 bg-gray-50 border rounded-xl font-bold outline-none">
                {ACADEMIC_MAP[formData.phase as Phase || 'PRIMARY'].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-black text-gray-500 uppercase">الأستاذ المخصص</label>
            <select value={formData.teacher_id} onChange={e => setFormData({ ...formData, teacher_id: e.target.value })} className="w-full px-4 py-2 bg-gray-50 border rounded-xl font-bold border-najmPurple/20 outline-none">
              <option value="">اختر أستاذ...</option>
              {filteredTeachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-black text-gray-500 uppercase">الحصص الشهرية</label>
              <input type="number" value={formData.monthly_sessions_limit} onChange={e => setFormData({ ...formData, monthly_sessions_limit: Number(e.target.value) })} className="w-full px-4 py-2 bg-gray-50 border rounded-xl font-bold" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-gray-500 uppercase">المبلغ الشهري</label>
              <input type="number" value={formData.total_amount} onChange={e => setFormData({ ...formData, total_amount: Number(e.target.value) })} className="w-full px-4 py-2 bg-gray-50 border rounded-xl font-bold" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-black text-danger/60 uppercase">التخفيض (خصم)</label>
              <input type="number" value={formData.discount_amount} onChange={e => setFormData({ ...formData, discount_amount: Number(e.target.value) })} className="w-full px-4 py-2 bg-danger/5 border border-danger/20 rounded-xl font-bold text-danger text-center outline-none" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-success/60 uppercase">المبلغ المدفوع</label>
              <input type="number" value={formData.paid_amount} onChange={e => setFormData({ ...formData, paid_amount: Number(e.target.value) })} className="w-full px-4 py-2 bg-success/5 border border-success/20 rounded-xl font-bold text-success text-center outline-none" />
            </div>
          </div>
          <button onClick={handleSave} disabled={loading} className="w-full py-4 bg-najmPurple text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all">
            {loading ? <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div> : <><Save size={20} /> حفظ التعديلات</>}
          </button>
        </div>
      </div>
    </div>
  );
};

const QuickPayModal: React.FC<{
  subjects: StudentSubject[];
  title: string;
  onClose: () => void;
  onSave: () => void;
}> = ({ subjects, title, onClose, onSave }) => {
  const totalRemaining = subjects.reduce((sum, sub) => sum + (sub.total_amount - (sub.discount_amount || 0) - sub.paid_amount), 0);

  const [paymentData, setPaymentData] = useState({
    payment_status: 'PAID' as 'PAID' | 'UNPAID',
    total_amount: totalRemaining,
    paid_amount: totalRemaining
  });
  const [loading, setLoading] = useState(false);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');

  useEffect(() => {
    getStaff().then(data => setStaff(data.filter(s => s.is_active)));
  }, []);

  const handlePay = async () => {
    if (!selectedStaffId) {
      alert('يرجى اختيار الموظف المستلم للمبلغ أولاً');
      return;
    }

    setLoading(true);
    try {
      let remainingToPay = paymentData.paid_amount;

      // If payment status is set to PAID but amount is 0, we still want to mark them
      // This handles the "MARK AS PAID" logic. 
      // If status is UNPAID, they probably shouldn't be here, but we'll follow the loop.

      for (const sub of subjects) {
        // Calculate debt for this specific subject considering discount
        const subDebt = sub.total_amount - (sub.discount_amount || 0) - sub.paid_amount;
        // Even if debt is 0 (already paid), we might want to "refresh" it if requested, 
        // but usually we settled only unpaid ones.

        const amountForThisSub = Math.min(remainingToPay, subDebt > 0 ? subDebt : (sub.total_amount - (sub.discount_amount || 0)));

        const result = await markPaymentAsPaid(sub.id, amountForThisSub, selectedStaffId, undefined);
        if (!result.success) {
          console.error(`Failed to pay for ${sub.subject_name}:`, result.error);
        }

        remainingToPay -= amountForThisSub;
        if (remainingToPay <= 0 && subjects.length > 1) break;
      }

      alert('تم تحديث حالة الدفع بنجاح ✅');
      onSave();
      onClose();
    } catch (err: any) {
      alert(`حدث خطأ: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95">
        <div className="bg-najmPurple p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl"><Wallet size={20} /></div>
            <h3 className="text-xl font-black">{title}</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl"><X size={24} /></button>
        </div>
        <div className="p-8 space-y-6">
          <div className="flex gap-4">
            <button onClick={() => setPaymentData({ ...paymentData, payment_status: 'PAID', paid_amount: paymentData.total_amount })} className={`flex-1 py-4 rounded-2xl border-2 font-black transition-all flex flex-col items-center gap-1 ${paymentData.payment_status === 'PAID' ? 'bg-success border-success text-white' : 'border-gray-100 text-gray-300'}`}>
              <CheckCircle2 size={24} /> خالص (تم الدفع)
            </button>
            <button onClick={() => setPaymentData({ ...paymentData, payment_status: 'UNPAID' })} className={`flex-1 py-4 rounded-2xl border-2 font-black transition-all flex flex-col items-center gap-1 ${paymentData.payment_status === 'UNPAID' ? 'bg-danger border-danger text-white' : 'border-gray-100 text-gray-300'}`}>
              <AlertCircle size={24} /> مستحق (دين)
            </button>
          </div>

          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-black text-gray-500 uppercase">الموظف المستلم للمبلغ</label>
              <select
                required
                value={selectedStaffId}
                onChange={e => setSelectedStaffId(e.target.value)}
                className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none focus:bg-white focus:border-najmPurple/20 font-black text-gray-700 transition-all appearance-none"
              >
                <option value="">اختر الموظف...</option>
                {staff.map(s => (
                  <option key={s.id} value={s.id}>{s.full_name}</option>
                ))}
              </select>
            </div>

            {subjects.some(s => (s.discount_amount || 0) > 0) && (
              <div className="p-4 bg-najmPurple/5 rounded-2xl border border-najmPurple/10 space-y-2">
                <div className="flex justify-between text-xs font-bold text-gray-500">
                  <span>إجمالي السعر الأصلي:</span>
                  <span>{subjects.reduce((sum, s) => sum + s.total_amount, 0)} دج</span>
                </div>
                <div className="flex justify-between text-xs font-black text-danger">
                  <span>إجمالي التخفيضات:</span>
                  <span>-{subjects.reduce((sum, s) => sum + (s.discount_amount || 0), 0)} دج</span>
                </div>
                <div className="pt-2 border-t border-najmPurple/10 flex justify-between text-sm font-black text-najmPurple">
                  <span>المطلوب بعد الخصم:</span>
                  <span>{totalRemaining} دج</span>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase">إجمالي المطلوب (د.ج)</label>
                  <input type="number" value={paymentData.total_amount} onChange={e => setPaymentData({ ...paymentData, total_amount: Number(e.target.value) })} className="w-full px-4 py-2 bg-gray-50 border rounded-xl font-black text-gray-800" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase">المبلغ المقبوض حالياً</label>
                  <input type="number" value={paymentData.paid_amount} onChange={e => setPaymentData({ ...paymentData, paid_amount: Number(e.target.value) })} className="w-full px-4 py-2 bg-gray-50 border rounded-xl font-black text-gray-800" />
                </div>
              </div>
              {paymentData.payment_status === 'UNPAID' && (
                <div className="p-4 bg-danger/5 text-danger rounded-2xl border border-danger/20 text-xs font-bold text-center">
                  سيتم تسجيل مديونية بقيمة {paymentData.total_amount - paymentData.paid_amount} د.ج على الطالب.
                </div>
              )}
            </div>
          </div>

          <button onClick={handlePay} disabled={loading} className="w-full py-4 bg-success text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all">
            {loading ? <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div> : <><CheckCircle2 size={20} /> تأكيد تحديث الدفع</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EditStudentModal: React.FC<{
  student: Student;
  onClose: () => void;
  onSave: () => void;
}> = ({ student, onClose, onSave }) => {
  const [formData, setFormData] = useState<Partial<Student>>({ ...student });
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const success = await updateStudent(student.id, {
        full_name: formData.full_name,
        phone: formData.phone,
        address: formData.address,
        birth_date: formData.birth_date,
        birth_place: formData.birth_place
      });

      if (success) {
        alert('تم تحديث بيانات الطالب بنجاح');
        onSave();
        onClose();
      }
    } catch (err: any) {
      alert(`فشل التحديث: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95">
        <div className="bg-najmPurple p-6 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl"><Edit2 size={20} /></div>
            <h3 className="text-xl font-black">تعديل بيانات الطالب</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl"><X size={24} /></button>
        </div>
        <div className="p-8 space-y-6">
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-black text-gray-500 uppercase">اسم الطالب الكامل</label>
              <input value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border rounded-2xl font-bold outline-none border-gray-100 focus:border-najmPurple/20 transition-all" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-gray-500 uppercase">رقم الهاتف</label>
              <input value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border rounded-2xl font-bold outline-none border-gray-100 focus:border-najmPurple/20 transition-all text-left" dir="ltr" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black text-gray-500 uppercase">العنوان</label>
              <input value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border rounded-2xl font-bold outline-none border-gray-100 focus:border-najmPurple/20 transition-all" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-black text-gray-500 uppercase">تاريخ الازدياد</label>
                <input type="date" value={formData.birth_date} onChange={e => setFormData({ ...formData, birth_date: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border rounded-2xl font-bold outline-none border-gray-100 focus:border-najmPurple/20 transition-all" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-black text-gray-500 uppercase">مكان الازدياد</label>
                <input value={formData.birth_place} onChange={e => setFormData({ ...formData, birth_place: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border rounded-2xl font-bold outline-none border-gray-100 focus:border-najmPurple/20 transition-all" />
              </div>
            </div>
          </div>
          <button onClick={handleSave} disabled={loading} className="w-full py-4 bg-najmPurple text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all">
            {loading ? <div className="w-6 h-6 border-4 border-white border-t-transparent rounded-full animate-spin"></div> : <><Save size={20} /> حفظ التغييرات</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export const StudentDetailsModal: React.FC<{
  student: Student;
  onClose: () => void;
}> = ({ student, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[200] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-najmPurple p-8 text-white relative flex-shrink-0">
          <div className="flex items-center gap-6">
            <div className="w-20 h-20 rounded-3xl bg-white/20 text-white flex items-center justify-center font-black text-3xl shadow-inner border border-white/10">
              {student.full_name ? student.full_name[0] : '?'}
            </div>
            <div>
              <h2 className="text-3xl font-black">{student.full_name}</h2>
              <div className="flex gap-4 mt-2">
                <span className="text-white/60 font-bold text-sm uppercase tracking-widest">ID: {student.id.slice(-8)}</span>
                <span className="bg-white/20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-white/10">ملف الطالب</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="absolute top-8 left-8 p-3 hover:bg-white/10 rounded-2xl transition-all group">
            <X size={24} className="group-hover:rotate-90 transition-transform duration-300" />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

            {/* Sidebar: Personal Info */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-gray-50/50 rounded-3xl p-6 border border-gray-100 space-y-6">
                <h3 className="text-sm font-black text-najmPurple uppercase tracking-wider flex items-center gap-2">
                  <AlertCircle size={16} /> المعلومات الشخصية
                </h3>

                <div className="space-y-4">
                  <div className="flex items-center gap-4 group">
                    <div className="p-3 bg-white rounded-xl shadow-sm text-gray-400 group-hover:text-najmPurple transition-colors border border-gray-100">
                      <Phone size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase">رقم الهاتف</p>
                      <p className="font-bold text-gray-800" dir="ltr">{student.phone}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 group">
                    <div className="p-3 bg-white rounded-xl shadow-sm text-gray-400 group-hover:text-najmPurple transition-colors border border-gray-100">
                      <MapPin size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase">العنوان</p>
                      <p className="font-bold text-gray-800">{student.address || 'غير محدد'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 group">
                    <div className="p-3 bg-white rounded-xl shadow-sm text-gray-400 group-hover:text-najmPurple transition-colors border border-gray-100">
                      <Calendar size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase">تاريخ الازدياد</p>
                      <p className="font-bold text-gray-800">{student.birth_date || 'غير محدد'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 group">
                    <div className="p-3 bg-white rounded-xl shadow-sm text-gray-400 group-hover:text-najmPurple transition-colors border border-gray-100">
                      <Users size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-gray-400 uppercase">مكان الازدياد</p>
                      <p className="font-bold text-gray-800">{student.birth_place || 'غير محدد'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Financial Quick View */}
              <div className="bg-najmOrange/5 rounded-3xl p-6 border border-najmOrange/10">
                <h3 className="text-sm font-black text-najmOrange uppercase tracking-wider flex items-center gap-2 mb-4">
                  <Wallet size={16} /> ملخص مالي
                </h3>
                {(() => {
                  const unpaidSubs = student.subjects?.filter(sub => sub.payment_status !== 'PAID') || [];
                  const totalDebt = unpaidSubs.reduce((acc, sub) => acc + (sub.total_amount - (sub.discount_amount || 0) - sub.paid_amount), 0);

                  return (
                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <span className="text-[10px] font-black text-gray-500 uppercase">إجمالي المستحقات</span>
                        <span className={`text-2xl font-black ${totalDebt > 0 ? 'text-danger' : 'text-success'}`}>
                          {totalDebt.toLocaleString()} دج
                        </span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${totalDebt > 0 ? 'bg-danger/50' : 'bg-success/50'}`}
                          style={{ width: totalDebt > 0 ? '100%' : '0%' }}
                        />
                      </div>
                      <p className="text-[10px] text-gray-400 font-bold text-center italic">
                        {totalDebt > 0 ? `هناك ${unpaidSubs.length} مواد تتطلب التسديد` : 'جميع المستحقات المالية مسددة'}
                      </p>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Main Area: Registered Subjects */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-gray-800 flex items-center gap-3">
                  <BookOpen size={20} className="text-najmPurple" /> المواد المسجلة
                  <span className="px-2.5 py-1 bg-najmPurple/10 text-najmPurple rounded-lg text-xs font-black">
                    {student.subjects?.length || 0}
                  </span>
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {student.subjects && student.subjects.length > 0 ? (
                  student.subjects.map(sub => {
                    const isSupport = sub.registration_type === 'SUPPORT_LESSONS';
                    const progress = (sub.monthly_sessions_used / sub.monthly_sessions_limit) * 100;
                    const debt = sub.total_amount - (sub.discount_amount || 0) - sub.paid_amount;

                    return (
                      <div key={sub.id} className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm hover:shadow-md transition-shadow group">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className={`p-2.5 rounded-2xl ${sub.registration_type === 'SUPPORT_LESSONS' ? 'bg-najmPurple/10 text-najmPurple' : sub.registration_type === 'CONVERSATION' ? 'bg-najmOrange/10 text-najmOrange' : 'bg-success/10 text-success'}`}>
                              {sub.registration_type === 'SUPPORT_LESSONS' ? <GraduationCap size={20} /> : sub.registration_type === 'CONVERSATION' ? <Languages size={20} /> : <BookOpen size={20} />}
                            </div>
                            <div>
                              <h4 className="font-black text-gray-800 tracking-tight leading-none">{sub.subject_name}</h4>
                              <p className="text-[10px] text-gray-400 font-bold mt-1 uppercase">
                                {sub.registration_type === 'SUPPORT_LESSONS' ? `${sub.phase} - ${sub.school_year}` :
                                  sub.registration_type === 'CONVERSATION' ? `${sub.language} - ${sub.level}` :
                                    (sub.group_name || 'دورة تكوينية')}
                              </p>
                            </div>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${sub.payment_status === 'PAID' ? 'bg-success/10 text-success' :
                            sub.payment_status === 'PARTIAL' ? 'bg-najmOrange/10 text-najmOrange' : 'bg-danger/10 text-danger'
                            }`}>
                            {sub.payment_status === 'PAID' ? 'خالص' : sub.payment_status === 'PARTIAL' ? 'جزء' : 'غير خالص'}
                          </span>
                        </div>

                        <div className="space-y-4">
                          <div className="flex justify-between text-[11px] font-black">
                            <span className="text-gray-400 uppercase tracking-widest">الأستاذ:</span>
                            <span className="text-gray-800">{sub.teacher?.full_name || 'غير محدد'}</span>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[10px] font-black">
                              <span className="text-gray-400 uppercase tracking-widest">استهلاك الحصص:</span>
                              <span className="text-gray-800">{sub.monthly_sessions_used} / {sub.monthly_sessions_limit}</span>
                            </div>
                            <div className="h-1.5 bg-gray-50 rounded-full overflow-hidden">
                              <div
                                className={`h-full transition-all duration-1000 ${progress >= 100 ? 'bg-danger' : 'bg-najmPurple'}`}
                                style={{ width: `${Math.min(progress, 100)}%` }}
                              />
                            </div>
                          </div>

                          <div className="pt-3 border-t border-gray-50 flex justify-between items-center text-[10px] font-black">
                            <span className="text-gray-400 uppercase tracking-widest">المستحق:</span>
                            <span className={debt > 0 ? 'text-danger' : 'text-success'}>
                              {debt.toLocaleString()} دج
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="col-span-2 py-12 text-center bg-gray-50/50 rounded-[2rem] border border-dashed border-gray-200">
                    <p className="text-gray-400 font-bold">لا يوجد مواد مسجلة لهذا الطالب</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-8 bg-gray-50/80 border-t border-gray-100 flex justify-end flex-shrink-0">
          <button
            onClick={onClose}
            className="px-10 py-4 bg-white text-gray-500 rounded-2xl font-black shadow-sm hover:bg-gray-100 hover:text-gray-700 transition-all border border-gray-200 block"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
};

export default StudentsList;
