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
  Hash,
  Eye,
  History as HistoryIcon,
  TrendingUp,
  X,
  Info,
  Trash2,
  RotateCcw,
  Plus
} from 'lucide-react';
import {
  getStudentSubjects,
  saveAttendance,
  getStudentAttendanceHistory,
  updateAttendance,
  deleteAttendance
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
  RegistrationType,
  Attendance as AttendanceType
} from '../types';

// --- Modal Component ---
const AttendanceDetailsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  studentSubject: StudentSubject;
  onDataChange?: () => void;
}> = ({ isOpen, onClose, studentSubject, onDataChange }) => {
  const [history, setHistory] = useState<AttendanceType[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Manual Entry State
  const [newRecordDate, setNewRecordDate] = useState(new Date().toISOString().split('T')[0]);
  const [newRecordStatus, setNewRecordStatus] = useState<'PRESENT' | 'ABSENT'>('PRESENT');

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const data = await getStudentAttendanceHistory(studentSubject.id);
      setHistory(data);
    } catch (error) {
      console.error("Failed to fetch attendance history", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchHistory();
    }
  }, [isOpen, studentSubject.id]);

  const handleToggleStatus = async (record: AttendanceType) => {
    setActionLoading(record.id);
    try {
      const newStatus = record.status === 'PRESENT' ? 'ABSENT' : 'PRESENT';
      await updateAttendance(record.id, { status: newStatus });
      await fetchHistory();
      if (onDataChange) onDataChange();
    } catch (error) {
      alert("خطأ في تحديث الحالة");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا السجل؟")) return;

    setActionLoading(id);
    try {
      await deleteAttendance(id);
      await fetchHistory();
      if (onDataChange) onDataChange();
    } catch (error) {
      alert("خطأ في حذف السجل");
    } finally {
      setActionLoading(null);
    }
  };

  const handleManualAdd = async () => {
    if (!newRecordDate) {
      alert("يرجى اختيار التاريخ");
      return;
    }

    setActionLoading('manual-add');
    try {
      const result = await saveAttendance([{
        student_subject_id: studentSubject.id,
        attendance_date: newRecordDate,
        status: newRecordStatus
      }]);

      if (result.success) {
        await fetchHistory();
        if (onDataChange) onDataChange();
      } else {
        alert("خطأ في إضافة الحصة: " + result.error);
      }
    } catch (error) {
      alert("خطأ غير متوقع عند الإضافة");
    } finally {
      setActionLoading(null);
    }
  };

  if (!isOpen) return null;

  const presentCount = history.filter(h => h.status === 'PRESENT').length;
  const absentCount = history.filter(h => h.status === 'ABSENT').length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-2xl rounded-[3rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="p-8 bg-najmPurple text-white flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
              <HistoryIcon size={24} />
            </div>
            <div>
              <h2 className="text-xl font-black">{studentSubject.student?.full_name}</h2>
              <p className="text-sm font-bold opacity-80">{studentSubject.subject_name} ({studentSubject.phase || studentSubject.language})</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto max-h-[75vh] custom-scrollbar">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-success/10 border border-success/20 p-6 rounded-[2rem] text-center">
              <div className="text-success font-black text-3xl">{presentCount}</div>
              <div className="text-success/70 font-bold text-xs uppercase mt-1">مرات الحضور</div>
            </div>
            <div className="bg-danger/10 border border-danger/20 p-6 rounded-[2rem] text-center">
              <div className="text-danger font-black text-3xl">{absentCount}</div>
              <div className="text-danger/70 font-bold text-xs uppercase mt-1">مرات الغياب</div>
            </div>
          </div>

          {/* Manual Entry Form */}
          <div className="bg-gray-50 p-6 rounded-[2.5rem] border border-gray-100 space-y-4">
            <h3 className="text-sm font-black text-gray-800 flex items-center gap-2">
              <Plus size={18} className="text-najmPurple" /> إضافة حصة يدوياً
            </h3>
            <div className="flex flex-col md:flex-row gap-4 items-end">
              <div className="flex-1 space-y-1.5 w-full">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">التاريخ</label>
                <input
                  type="date"
                  value={newRecordDate}
                  onChange={e => setNewRecordDate(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-gray-100 rounded-xl font-bold text-gray-700 outline-none focus:ring-2 focus:ring-najmPurple/20"
                />
              </div>
              <div className="flex-1 space-y-1.5 w-full">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">الحالة</label>
                <div className="grid grid-cols-2 gap-2 bg-white p-1 rounded-xl border border-gray-100">
                  <button
                    onClick={() => setNewRecordStatus('PRESENT')}
                    className={`py-2 rounded-lg text-xs font-black transition-all ${newRecordStatus === 'PRESENT' ? 'bg-success text-white shadow-sm' : 'text-gray-400 hover:text-success'}`}
                  >
                    حاضر
                  </button>
                  <button
                    onClick={() => setNewRecordStatus('ABSENT')}
                    className={`py-2 rounded-lg text-xs font-black transition-all ${newRecordStatus === 'ABSENT' ? 'bg-danger text-white shadow-sm' : 'text-gray-400 hover:text-danger'}`}
                  >
                    غائب
                  </button>
                </div>
              </div>
              <button
                onClick={handleManualAdd}
                disabled={actionLoading === 'manual-add'}
                className="bg-najmPurple text-white px-6 py-3 rounded-xl font-black shadow-lg shadow-najmPurple/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 min-w-[120px]"
              >
                {actionLoading === 'manual-add' ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div> : 'إضافة'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-black text-gray-800 flex items-center gap-2">
              <TrendingUp size={20} className="text-najmPurple" /> سجل الحصص الأخيرة
            </h3>

            <div className="max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {loading ? (
                <div className="text-center py-10 text-gray-400 font-bold animate-pulse">جاري جلب السجل...</div>
              ) : history.length === 0 ? (
                <div className="text-center py-10 text-gray-400 font-bold">لا يوجد سجل حضور مسجل بعد</div>
              ) : (
                <div className="space-y-3">
                  {history.map((record) => (
                    <div key={record.id} className="flex justify-between items-center p-4 bg-gray-50 rounded-2xl border border-gray-100 group hover:border-najmPurple/30 transition-all">
                      <div className="flex items-center gap-3">
                        <div className={`w-2.5 h-2.5 rounded-full ${record.status === 'PRESENT' ? 'bg-success' : 'bg-danger'}`} />
                        <span className="font-bold text-gray-700">{new Date(record.attendance_date).toLocaleDateString('ar-DZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-4 py-1 rounded-full text-[10px] font-black ${record.status === 'PRESENT' ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'}`}>
                          {record.status === 'PRESENT' ? 'حاضر' : 'غائب'}
                        </span>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleToggleStatus(record)}
                            disabled={!!actionLoading}
                            className="p-2 text-najmPurple hover:bg-najmPurple/10 rounded-lg transition-colors"
                            title="تغيير الحالة"
                          >
                            <RotateCcw size={14} className={actionLoading === record.id ? 'animate-spin' : ''} />
                          </button>
                          <button
                            onClick={() => handleDelete(record.id)}
                            disabled={!!actionLoading}
                            className="p-2 text-danger hover:bg-danger/10 rounded-lg transition-colors"
                            title="حذف السجل"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-8 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button onClick={onClose} className="px-8 py-3 bg-white text-gray-600 border border-gray-200 rounded-2xl font-black hover:bg-gray-100 transition-all">
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

const Attendance: React.FC = () => {
  // --- Basic State ---
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [regType, setRegType] = useState<RegistrationType | 'TRAINING' | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // --- Modal State ---
  const [selectedForDetails, setSelectedForDetails] = useState<StudentSubject | null>(null);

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
    } else if (regType === 'CONVERSATION') {
      if (selectedLanguage) result = result.filter(s => s.language === selectedLanguage);
      if (selectedLevel) result = result.filter(s => s.level === selectedLevel);
    } else if (regType === 'TRAINING') {
      result = allRoster.filter(s => s.registration_type === 'TRAINING_COURSE');
      if (selectedSubject) result = result.filter(s => s.subject_name === selectedSubject);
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
    } else if (regType === 'CONVERSATION') {
      return !!selectedLanguage; // Level is optional often, but Language is core
    } else {
      return !!selectedSubject;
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

      <button
        onClick={() => setRegType('TRAINING')}
        className="group relative bg-white p-10 rounded-[3rem] border-2 border-transparent hover:border-success hover:shadow-2xl transition-all flex flex-col items-center gap-6 md:col-span-2"
      >
        <div className="w-24 h-24 bg-success/10 text-success rounded-3xl flex items-center justify-center group-hover:scale-110 group-hover:bg-success group-hover:text-white transition-all">
          <TrendingUp size={48} />
        </div>
        <div className="text-center">
          <h3 className="text-2xl font-black text-gray-800">الدورات التكوينية</h3>
          <p className="text-gray-400 font-bold mt-2">برامج تدريبية تخصصية</p>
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
      ) : regType === 'CONVERSATION' ? (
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
      ) : (
        <div className="space-y-1.5 flex-1 min-w-[200px] animate-in slide-in-from-right">
          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mr-2">الدورة التكوينية</label>
          <select
            value={selectedSubject || ''}
            onChange={e => setSelectedSubject(e.target.value)}
            className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-gray-700 focus:ring-2 focus:ring-success/20 outline-none"
          >
            <option value="">اختار الدورة...</option>
            {Array.from(new Set(allRoster.filter(s => s.registration_type === 'TRAINING_COURSE').map(s => s.subject_name))).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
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
                        <th className="px-8 py-5 text-sm font-black text-gray-400 uppercase tracking-widest text-center">التفاصيل</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {loading ? (
                        <tr><td colSpan={5} className="px-8 py-20 text-center text-gray-400 font-bold animate-pulse">جاري جلب القائمة...</td></tr>
                      ) : filteredRoster.length === 0 ? (
                        <tr><td colSpan={5} className="px-8 py-32 text-center text-gray-400 font-bold">لا يوجد طلبة مسجلين في هذا البرنامج</td></tr>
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
                            <td className="px-8 py-5 whitespace-nowrap text-center">
                              <button
                                onClick={() => setSelectedForDetails(sub)}
                                className="p-3 text-najmPurple hover:bg-najmPurple/10 rounded-2xl transition-all border border-transparent hover:border-najmPurple/20"
                                title="عرض التفاصيل"
                              >
                                <Eye size={20} />
                              </button>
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

      {selectedForDetails && (
        <AttendanceDetailsModal
          isOpen={!!selectedForDetails}
          onClose={() => setSelectedForDetails(null)}
          studentSubject={selectedForDetails}
          onDataChange={fetchData}
        />
      )}
    </div>
  );
};

export default Attendance;
