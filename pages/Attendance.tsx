import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck,
  Save,
  CheckCircle2,
  XCircle,
  Calendar,
  Search,
  Users,
  GraduationCap,
  Languages,
  AlertCircle,
  Clock,
  LayoutGrid,
  ChevronLeft,
  BookOpen,
  Filter,
  Check,
  ChevronRight,
  UserCheck,
  UserX,
  CreditCard,
  Hash
} from 'lucide-react';
import {
  getStudentSubjects,
  saveAttendance
} from '../services/supabaseServices';
import {
  StudentSubject,
  Phase,
  SUPPORT_SUBJECTS,
  ACADEMIC_MAP,
  PHASE_SUBJECTS,
  CONVERSATION_LANGUAGES,
  Level,
  Language,
  RegistrationType
} from '../types';

const Attendance: React.FC = () => {
  // --- Basic State ---
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [regType, setRegType] = useState<RegistrationType | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // --- Support Filters ---
  const [selectedPhase, setSelectedPhase] = useState<Phase | null>(null);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

  // --- Conversation Filters ---
  const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<Level | null>(null);

  // --- Data ---
  const [allRoster, setAllRoster] = useState<StudentSubject[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, 'PRESENT' | 'ABSENT'>>({});

  // Fetch all registered subjects on mount
  const fetchData = async () => {
    setLoading(true);
    const data = await getStudentSubjects();
    setAllRoster(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter Logic
  const filteredRoster = useMemo(() => {
    if (!regType) return [];

    let result = allRoster.filter(s => s.registration_type === regType);

    if (regType === 'SUPPORT_LESSONS') {
      if (selectedPhase) result = result.filter(s => s.phase === selectedPhase);
      if (selectedYear) result = result.filter(s => s.school_year === selectedYear);
      if (selectedSubject) result = result.filter(s => s.subject_name === selectedSubject);
    } else {
      if (selectedLanguage) result = result.filter(s => s.language === selectedLanguage);
      if (selectedLevel) result = result.filter(s => s.level === selectedLevel);
    }

    result = result.filter(s =>
      (s.student?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.student?.phone.includes(searchTerm)
    );

    return result;
  }, [allRoster, regType, selectedPhase, selectedYear, selectedSubject, selectedLanguage, selectedLevel, searchTerm]);

  // Stats
  const stats = useMemo(() => {
    const total = filteredRoster.length;
    let present = 0;
    let absent = 0;
    Object.values(attendanceMap).forEach(status => {
      if (status === 'PRESENT') present++;
      if (status === 'ABSENT') absent++;
    });
    const unpaid = filteredRoster.filter(s => s.payment_status === 'UNPAID').length;
    return { total, present, absent, unpaid };
  }, [filteredRoster, attendanceMap]);

  // Is list ready to show?
  const isFilterComplete = useMemo(() => {
    if (!regType) return false;
    if (regType === 'SUPPORT_LESSONS') {
      return !!(selectedPhase && selectedYear && selectedSubject);
    } else {
      return !!selectedLanguage; // Level is optional often, but Language is core
    }
  }, [regType, selectedPhase, selectedYear, selectedSubject, selectedLanguage]);

  // Handlers
  const handleToggleAttendance = (subId: string, status: 'PRESENT' | 'ABSENT') => {
    setAttendanceMap(prev => ({
      ...prev,
      [subId]: prev[subId] === status ? undefined : status
    } as any));
  };

  const handleSave = async () => {
    const studentsToSave = filteredRoster.filter(s => attendanceMap[s.id]);
    if (studentsToSave.length === 0) {
      alert('يرجى تسجيل الحضور لطالب واحد على الأقل');
      return;
    }

    setSaving(true);
    const records = studentsToSave.map(s => ({
      student_subject_id: s.id,
      attendance_date: date,
      status: attendanceMap[s.id] as 'PRESENT' | 'ABSENT'
    }));

    const result = await saveAttendance(records as any);
    if (result.success) {
      alert('تم حفظ الحضور بنجاح');
      setAttendanceMap({});
      await fetchData(); // Auto-refresh to show updated sessions and status
    } else {
      console.error('Attendance Save Error:', result.error);
      alert(`حدث خطأ أثناء الحفظ: ${result.error}`);
    }
    setSaving(false);
  };

  const resetFilters = () => {
    setRegType(null);
    setSelectedPhase(null);
    setSelectedYear(null);
    setSelectedSubject(null);
    setSelectedLanguage(null);
    setSelectedLevel(null);
    setSearchTerm('');
    setAttendanceMap({});
  };

  // --- Render Helpers ---
  const renderSelectionTiles = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in zoom-in duration-300">
      <button
        onClick={() => setRegType('SUPPORT_LESSONS')}
        className="group relative bg-white p-10 rounded-[3rem] border-2 border-transparent hover:border-najmPurple hover:shadow-2xl transition-all flex flex-col items-center gap-6"
      >
        <div className="w-24 h-24 bg-najmPurple/10 text-najmPurple rounded-3xl flex items-center justify-center group-hover:scale-110 group-hover:bg-najmPurple group-hover:text-white transition-all">
          <GraduationCap size={48} />
        </div>
        <div className="text-center">
          <h3 className="text-2xl font-black text-gray-800">دروس الدعم</h3>
          <p className="text-gray-400 font-bold mt-2">ابتدائي، متوسط، وثانوي</p>
        </div>
      </button>
      <button
        onClick={() => setRegType('CONVERSATION')}
        className="group relative bg-white p-10 rounded-[3rem] border-2 border-transparent hover:border-najmOrange hover:shadow-2xl transition-all flex flex-col items-center gap-6"
      >
        <div className="w-24 h-24 bg-najmOrange/10 text-najmOrange rounded-3xl flex items-center justify-center group-hover:scale-110 group-hover:bg-najmOrange group-hover:text-white transition-all">
          <Languages size={48} />
        </div>
        <div className="text-center">
          <h3 className="text-2xl font-black text-gray-800">المحادثة</h3>
          <p className="text-gray-400 font-bold mt-2">تحسين اللغات الأجنبية</p>
        </div>
      </button>
    </div>
  );

  const renderFilters = () => (
    <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-wrap gap-4 items-end animate-in slide-in-from-top-4 duration-500">
      <button onClick={resetFilters} className="p-3.5 bg-gray-50 text-gray-400 rounded-xl hover:bg-gray-100 transition-all" title="رجوع للرئيسية">
        <ChevronRight size={20} />
      </button>

      {regType === 'SUPPORT_LESSONS' ? (
        <>
          <div className="space-y-1.5 flex-1 min-w-[150px]">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">الطور التعليمي</label>
            <select
              value={selectedPhase || ''}
              onChange={e => { setSelectedPhase(e.target.value as Phase); setSelectedYear(null); setSelectedSubject(null); }}
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-gray-700 focus:ring-2 focus:ring-najmPurple/20 outline-none"
            >
              <option value="">اختار الطور...</option>
              <option value="PRIMARY">ابتدائي</option>
              <option value="MIDDLE">متوسط</option>
              <option value="SECONDARY">ثانوي</option>
            </select>
          </div>

          <div className={`space-y-1.5 flex-1 min-w-[150px] transition-all ${!selectedPhase ? 'opacity-30 pointer-events-none' : ''}`}>
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">السنة الدراسية</label>
            <select
              value={selectedYear || ''}
              onChange={e => { setSelectedYear(e.target.value); setSelectedSubject(null); }}
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-gray-700 focus:ring-2 focus:ring-najmPurple/20 outline-none"
            >
              <option value="">اختار السنة...</option>
              {selectedPhase && ACADEMIC_MAP[selectedPhase].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className={`space-y-1.5 flex-1 min-w-[150px] transition-all ${!selectedYear ? 'opacity-30 pointer-events-none' : ''}`}>
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">المادة</label>
            <select
              value={selectedSubject || ''}
              onChange={e => setSelectedSubject(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-gray-700 focus:ring-2 focus:ring-najmPurple/20 outline-none"
            >
              <option value="">اختار المادة...</option>
              {selectedPhase && PHASE_SUBJECTS[selectedPhase].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </>
      ) : (
        <>
          <div className="space-y-1.5 flex-1 min-w-[200px]">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">اللغة</label>
            <select
              value={selectedLanguage || ''}
              onChange={e => setSelectedLanguage(e.target.value as Language)}
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-gray-700 focus:ring-2 focus:ring-najmOrange/20 outline-none"
            >
              <option value="">اختار اللغة...</option>
              {CONVERSATION_LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div className={`space-y-1.5 flex-1 min-w-[200px] transition-all ${!selectedLanguage ? 'opacity-30 pointer-events-none' : ''}`}>
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">المستوى (اختياري)</label>
            <select
              value={selectedLevel || ''}
              onChange={e => setSelectedLevel(e.target.value as Level)}
              className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-gray-700 focus:ring-2 focus:ring-najmOrange/20 outline-none"
            >
              <option value="">كل المستويات</option>
              {['A1', 'A2', 'B1', 'B2', 'C1', 'TCF', 'IELTS'].map(lv => <option key={lv} value={lv}>{lv}</option>)}
            </select>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-najmPurple rounded-2xl flex items-center justify-center text-white shadow-xl shadow-najmPurple/20">
            <ClipboardCheck size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-gray-800">نظام التحضير</h1>
            <p className="text-gray-500 font-bold">إدارة الحضور والغياب بشكل احترافي</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-najmPurple" size={20} />
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="pr-12 pl-6 py-3.5 bg-gray-50 rounded-[1.5rem] border-none font-black text-najmPurple outline-none focus:ring-2 focus:ring-najmPurple/10 transition-all cursor-pointer"
            />
          </div>
          {isFilterComplete && stats.total > 0 && (
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-success text-white px-10 py-3.5 rounded-[1.5rem] flex items-center gap-3 font-black shadow-xl shadow-success/20 hover:scale-[1.05] active:scale-95 transition-all disabled:opacity-50"
            >
              {saving ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <><Save size={20} /> حفظ {stats.present + stats.absent} طالب</>
              )}
            </button>
          )}
        </div>
      </div>

      {!regType ? renderSelectionTiles() : (
        <div className="space-y-6">
          {renderFilters()}

          {isFilterComplete && (
            <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-500">
              {/* Stats & Search */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2 bg-white p-4 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="ابحث بالاسم أو رقم الهاتف..."
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      className="w-full pr-12 pl-4 py-3 bg-gray-50 border-none rounded-2xl font-bold text-gray-700 outline-none focus:ring-2 focus:ring-najmPurple/20"
                    />
                  </div>
                </div>
                <div className="bg-white px-6 py-4 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-gray-400 uppercase">الطلاب</span>
                    <span className="text-xl font-black text-gray-800">{stats.total}</span>
                  </div>
                  <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center text-gray-400">
                    <Users size={20} />
                  </div>
                </div>
                <div className="bg-white px-6 py-4 rounded-3xl border border-gray-100 shadow-sm flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">الحضور</span>
                    <span className="text-xl font-black text-success">{stats.present} / {stats.total}</span>
                  </div>
                  <div className="w-10 h-10 bg-success/10 rounded-xl flex items-center justify-center text-success">
                    <UserCheck size={20} />
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="bg-gray-50/50 border-b border-gray-100">
                        <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-widest">الطالب</th>
                        <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-widest">الرصيد</th>
                        <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-widest">حالة الدفع</th>
                        <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-widest">تسجيل الحضور</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {loading ? (
                        <tr><td colSpan={4} className="px-8 py-20 text-center text-gray-400 font-bold animate-pulse">جاري جلب القائمة...</td></tr>
                      ) : filteredRoster.length === 0 ? (
                        <tr><td colSpan={4} className="px-8 py-32 text-center text-gray-400 font-bold">لا يوجد طلبة مسجلين في هذا البرنامج</td></tr>
                      ) : filteredRoster.map(sub => {
                        const isPresent = attendanceMap[sub.id] === 'PRESENT';
                        const isAbsent = attendanceMap[sub.id] === 'ABSENT';
                        const left = (sub.monthly_sessions_limit || 0) - (sub.monthly_sessions_used || 0);

                        return (
                          <tr key={sub.id} className={`group hover:bg-gray-50 transition-all ${isPresent ? 'bg-success/[0.02]' : isAbsent ? 'bg-danger/[0.02]' : ''}`}>
                            <td className="px-8 py-5 whitespace-nowrap">
                              <div className="flex items-center gap-4">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black ${isPresent ? 'bg-success text-white' : isAbsent ? 'bg-danger text-white' : 'bg-najmPurple/10 text-najmPurple group-hover:bg-najmPurple group-hover:text-white transition-all'}`}>
                                  {sub.student?.full_name?.[0] || '?'}
                                </div>
                                <div>
                                  <div className="text-base font-black text-gray-800">{sub.student?.full_name}</div>
                                  <div className="text-xs font-bold text-gray-400 flex items-center gap-1"><Hash size={10} /> {sub.student?.phone}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-8 py-5 whitespace-nowrap">
                              <div className="flex flex-col">
                                <span className={`text-base font-black ${left <= 0 ? 'text-danger' : 'text-gray-700'}`}>{left} حصص متبقية</span>
                                <span className="text-[10px] font-bold text-gray-400">من أصل {sub.monthly_sessions_limit} حصص</span>
                              </div>
                            </td>
                            <td className="px-8 py-5 whitespace-nowrap">
                              <span className={`px-4 py-1.5 rounded-xl text-[10px] font-black inline-flex items-center gap-2 ${sub.payment_status === 'PAID' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger border border-danger/20 animate-pulse'}`}>
                                {sub.payment_status === 'PAID' ? <Check size={12} /> : <AlertCircle size={12} />}
                                {sub.payment_status === 'PAID' ? 'تم التسديد' : 'غير مسدد'}
                              </span>
                            </td>
                            <td className="px-8 py-5 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleToggleAttendance(sub.id, 'PRESENT')}
                                  className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all border-2 flex items-center gap-2 ${isPresent ? 'bg-success border-success text-white shadow-lg' : 'bg-white border-gray-100 text-gray-400 hover:border-success/30 hover:text-success'}`}
                                >
                                  <UserCheck size={16} /> حاضر
                                </button>
                                <button
                                  onClick={() => handleToggleAttendance(sub.id, 'ABSENT')}
                                  className={`px-6 py-2.5 rounded-xl text-xs font-black transition-all border-2 flex items-center gap-2 ${isAbsent ? 'bg-danger border-danger text-white shadow-lg' : 'bg-white border-gray-100 text-gray-400 hover:border-danger/30 hover:text-danger'}`}
                                >
                                  <UserX size={16} /> غائب
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {!isFilterComplete && (
            <div className="bg-white rounded-[3rem] p-32 text-center border-4 border-dashed border-gray-100 flex flex-col items-center">
              <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center text-gray-200 mb-8 border-4 border-white shadow-inner">
                <Filter size={48} />
              </div>
              <h3 className="text-2xl font-black text-gray-400">يرجى اختيار البرنامج الدراسي للبدء</h3>
              <p className="text-gray-300 font-bold mt-2">حدد الخيارات أعلاه لعرض قائمة الطلاب</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Attendance;