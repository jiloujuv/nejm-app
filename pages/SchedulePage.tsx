
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Plus,
  GraduationCap,
  Languages,
  X,
  Save,
  AlertTriangle,
  Calendar,
  Trash2,
  Users,
  Search,
  BookOpen,
  User,
  Edit2,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Info,
  ArrowRight,
  ChevronLeft
} from 'lucide-react';
import {
  getSchedules,
  getTeachers,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  checkScheduleConflict,
  getSuggestedTeachers,
  getTeacherWeeklyLoad
} from '../services/supabaseServices';
import { Schedule, Teacher, RegistrationType, Phase, Language, Level, SUPPORT_SUBJECTS, PHASE_SUBJECTS, CONVERSATION_LANGUAGES, ACADEMIC_MAP } from '../types';

const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const TIME_SLOTS = Array.from({ length: 25 }, (_, i) => {
  const h = Math.floor(i / 2) + 8;
  const m = i % 2 === 0 ? '00' : '30';
  return `${h.toString().padStart(2, '0')}:${m}`;
});

const DURATIONS = [1, 1.5, 2, 3, 4];
const ROOMS = Array.from({ length: 10 }, (_, i) => (i + 1).toString());

interface RenderSchedule extends Schedule {
  gridRowStart: number;
  gridRowEnd: number;
  visualColumn: number;
  totalColumns: number;
}

const SchedulePage: React.FC = () => {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [suggestedTeachers, setSuggestedTeachers] = useState<Array<Teacher & { currentLoad: number; isConflict: boolean }>>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [roomFilter, setRoomFilter] = useState<string>('ALL');
  const [activeCategory, setActiveCategory] = useState<'PRIMARY' | 'MIDDLE' | 'SECONDARY' | 'CONVERSATION'>('PRIMARY');
  const { category } = useParams<{ category: string }>();
  const navigate = useNavigate();

  // Sync state with URL parameter
  useEffect(() => {
    if (category && ['PRIMARY', 'MIDDLE', 'SECONDARY', 'CONVERSATION'].includes(category)) {
      setActiveCategory(category as any);
    }
  }, [category]);

  const changeCategory = (newCat: string) => {
    setActiveCategory(newCat as any);
    navigate(`/schedule/${newCat}`);
  };

  const [form, setForm] = useState<{
    registration_type: RegistrationType;
    subject_name: string;
    phase?: Phase;
    school_year?: string;
    language?: Language;
    level?: Level;
    teacher_id: string;
    day: string;
    start_time: string;
    duration: number;
    room: string;
  }>({
    registration_type: 'SUPPORT_LESSONS',
    subject_name: SUPPORT_SUBJECTS[0],
    phase: 'PRIMARY',
    school_year: ACADEMIC_MAP['PRIMARY'][0],
    teacher_id: '',
    day: 'السبت',
    start_time: '08:00',
    duration: 1,
    room: '1'
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sch, tchs] = await Promise.all([getSchedules(), getTeachers()]);
      setSchedules(sch);
      setTeachers(tchs);
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Calculate End Time
  const calculatedEndTime = useMemo(() => {
    const [h, m] = form.start_time.split(':').map(Number);
    const totalMinutes = h * 60 + m + form.duration * 60;
    const endH = Math.floor(totalMinutes / 60);
    const endM = totalMinutes % 60;
    return `${endH.toString().padStart(2, '0')}:${endM.toString().padStart(2, '0')}`;
  }, [form.start_time, form.duration]);

  // Fetch AI Suggestions & Warnings
  useEffect(() => {
    if (showModal) {
      const runChecks = async () => {
        const suggestions = await getSuggestedTeachers({
          registration_type: form.registration_type,
          subject_name: form.subject_name,
          phase: form.phase,
          day: form.day,
          start_time: form.start_time,
          end_time: calculatedEndTime,
          excludeId: editingId || undefined
        });
        setSuggestedTeachers(suggestions);

        // Warning for selected teacher
        if (form.teacher_id) {
          const load = await getTeacherWeeklyLoad(form.teacher_id);
          const tch = teachers.find(t => t.id === form.teacher_id);
          const max = tch?.max_weekly_hours || 30;
          if (load >= max * 0.8) {
            setLoadWarning(`⚠️ هذا الأستاذ استهلك ${load}/${max} ساعة من طاقته الأسبوعية (أكثر من 80%).`);
          } else {
            setLoadWarning(null);
          }
        } else {
          setLoadWarning(null);
        }

        // Standard conflict check
        const payload = {
          ...form,
          end_time: calculatedEndTime,
          phase: form.registration_type === 'SUPPORT_LESSONS' ? form.phase : undefined,
          school_year: form.registration_type === 'SUPPORT_LESSONS' ? form.school_year : undefined,
        };
        const conflictMsg = await checkScheduleConflict(payload, editingId || undefined);
        setError(conflictMsg);
      };
      runChecks();
    }
  }, [form, calculatedEndTime, showModal, editingId, teachers]);

  const handleOpenAdd = () => {
    setEditingId(null);
    const isConv = activeCategory === 'CONVERSATION';
    setForm({
      registration_type: isConv ? 'CONVERSATION' : 'SUPPORT_LESSONS',
      subject_name: isConv ? CONVERSATION_LANGUAGES[0] : SUPPORT_SUBJECTS[0],
      phase: isConv ? undefined : activeCategory,
      school_year: isConv ? undefined : ACADEMIC_MAP[activeCategory][0],
      teacher_id: '',
      day: 'السبت',
      start_time: '08:00',
      duration: 1,
      room: '1'
    });
    setError(null);
    setShowModal(true);
  };

  const handleOpenEdit = (s: Schedule) => {
    setEditingId(s.id);
    setForm({
      registration_type: s.registration_type,
      subject_name: s.subject_name,
      phase: s.phase,
      school_year: s.school_year,
      language: s.language,
      level: s.level,
      teacher_id: s.teacher_id,
      day: s.day,
      start_time: s.start_time,
      duration: s.duration,
      room: s.room
    });
    setError(null);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (error) return;

    setSaving(true);
    const payload: Omit<Schedule, 'id'> = {
      ...form,
      end_time: calculatedEndTime,
      phase: form.registration_type === 'SUPPORT_LESSONS' ? form.phase : undefined,
      school_year: form.registration_type === 'SUPPORT_LESSONS' ? form.school_year : undefined,
    };

    let success = false;
    let errorMessage = '';

    if (editingId) {
      const result = await updateSchedule(editingId, payload);
      success = result.success;
      errorMessage = result.error || '';
    } else {
      const result = await createSchedule(payload);
      success = result.success;
      errorMessage = result.error || '';
    }

    if (success) {
      setShowModal(false);
      fetchData();
    } else {
      setError(errorMessage || 'حدث خطأ أثناء حفظ الجدول. يرجى مراجعة البيانات.');
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    const success = await deleteSchedule(deleteConfirmId);
    if (success) {
      setDeleteConfirmId(null);
      fetchData();
    }
  };

  const processedSchedules = useMemo(() => {
    const timeToRow = (t: string) => {
      const [h, m] = t.split(':').map(Number);
      return (h - 8) * 2 + (m >= 30 ? 1 : 0) + 1;
    };

    const dayGrouped: Record<string, RenderSchedule[]> = {};
    const filtered = schedules.filter(s => {
      const roomMatch = roomFilter === 'ALL' || s.room === roomFilter;
      let categoryMatch = false;

      if (activeCategory === 'CONVERSATION') {
        categoryMatch = s.registration_type === 'CONVERSATION';
      } else {
        categoryMatch = s.registration_type === 'SUPPORT_LESSONS' && s.phase === activeCategory;
      }

      return roomMatch && categoryMatch;
    });

    DAYS.forEach(day => {
      const daySessions = filtered.filter(s => s.day === day)
        .sort((a, b) => a.start_time.localeCompare(b.start_time));

      const groups: Schedule[][] = [];
      daySessions.forEach(s => {
        let placed = false;
        for (const group of groups) {
          const overlaps = group.some(gs => s.start_time < gs.end_time && s.end_time > gs.start_time);
          if (overlaps) { group.push(s); placed = true; break; }
        }
        if (!placed) groups.push([s]);
      });

      const dayRender: RenderSchedule[] = [];
      groups.forEach(group => {
        group.forEach((s, idx) => {
          dayRender.push({
            ...s,
            gridRowStart: timeToRow(s.start_time),
            gridRowEnd: timeToRow(s.end_time),
            visualColumn: idx,
            totalColumns: group.length
          });
        });
      });
      dayGrouped[day] = dayRender;
    });
    return dayGrouped;
  }, [schedules, roomFilter, activeCategory]);

  return (
    <div className="space-y-6 animate-in fade-in duration-700 pb-10">
      <div className="bg-white p-6 md:p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-gray-800 tracking-tight">
            {activeCategory === 'PRIMARY' ? 'جدول الطور الابتدائي' :
              activeCategory === 'MIDDLE' ? 'جدول الطور المتوسط' :
                activeCategory === 'SECONDARY' ? 'جدول الطور الثانوي' : 'جدول لغات المحادثة'}
          </h1>
          <div className="flex items-center gap-4 mt-2 text-gray-400 font-bold text-sm">
            <span>توزيع الحصص، القاعات، والأساتذة</span>
            <span className="w-1.5 h-1.5 rounded-full bg-gray-200"></span>
            <div className="flex items-center gap-1.5 text-success">
              <ShieldCheck size={14} /> نظام المتابعة نشط
            </div>
          </div>
        </div>

        <div className="bg-white p-3 md:p-4 rounded-[2rem] shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-2xl border border-gray-100">
              <span className="text-[10px] font-black text-gray-400 pr-2 uppercase">تصفية القاعة:</span>
              <select value={roomFilter} onChange={e => setRoomFilter(e.target.value)} className="bg-white border-none rounded-xl text-xs font-black text-najmPurple px-4 py-2 outline-none shadow-sm cursor-pointer">
                <option value="ALL">جميع القاعات</option>
                {ROOMS.map(r => <option key={r} value={r}>قاعة {r}</option>)}
              </select>
            </div>
            <button onClick={handleOpenAdd} className={`${activeCategory === 'CONVERSATION' ? 'bg-najmOrange shadow-najmOrange/20' : 'bg-najmPurple shadow-najmPurple/20'} text-white px-8 py-3.5 rounded-2xl flex items-center gap-2 font-black shadow-xl hover:scale-[1.02] active:scale-95 transition-all`}>
              <Plus size={22} /> إضافة حصة
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-xl border border-gray-100 overflow-hidden flex flex-col h-[850px] relative">
        <div className="grid grid-cols-[100px_repeat(7,1fr)] bg-gray-50 border-b sticky top-0 z-40 shadow-sm border-gray-200">
          <div className="py-6 border-l border-gray-200 flex items-center justify-center bg-gray-50"><Clock className="text-gray-400" size={20} /></div>
          {DAYS.map(day => (
            <div key={day} className="py-6 text-center font-black text-gray-700 text-xs border-l border-gray-200 last:border-0 flex flex-col gap-1 items-center bg-gray-50">
              <span className="text-gray-400 text-[10px] uppercase tracking-widest">يوم</span>
              <span className="text-lg tracking-tight">{day}</span>
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto relative custom-scrollbar">
          <div className="grid grid-cols-[100px_repeat(7,1fr)] relative min-w-[1200px]">
            <div className="grid grid-cols-[100px_repeat(7,1fr)] relative min-w-[1400px]">
              <div className="bg-gray-50/30 border-l border-gray-100/50">
                {TIME_SLOTS.map((time) => (
                  <div key={time} className="h-[90px] border-b border-gray-100 flex flex-col items-center justify-center text-xs font-black text-gray-300 relative group">
                    <span className="group-hover:text-najmPurple transition-colors">{time}</span>
                  </div>
                ))}
              </div>

              {DAYS.map(day => (
                <div key={day} className="relative border-l border-gray-200 last:border-0 bg-white grid grid-rows-[repeat(24,90px)]">
                  {Array.from({ length: 24 }).map((_, i) => <div key={i} className="border-b border-gray-50 pointer-events-none"></div>)}
                  {processedSchedules[day].map(s => (
                    <div key={s.id} className="absolute p-2 transition-all duration-300 z-10 hover:z-50"
                      style={{
                        top: `${(s.gridRowStart - 1) * 90}px`,
                        height: `${(s.gridRowEnd - s.gridRowStart) * 90}px`,
                        width: `${100 / s.totalColumns}%`,
                        right: `${(s.visualColumn * 100) / s.totalColumns}%`,
                      }}
                    >
                      <div className={`h-full rounded-2xl p-4 flex flex-col relative group border overflow-hidden transition-all duration-300 shadow-sm hover:shadow-xl ${s.registration_type === 'CONVERSATION'
                          ? 'bg-orange-50 border-orange-200 border-r-4 border-r-najmOrange text-orange-950'
                          : 'bg-purple-50 border-purple-200 border-r-4 border-r-najmPurple text-purple-950'
                        }`}>
                        <div className="flex items-start justify-between relative z-10">
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${s.registration_type === 'CONVERSATION' ? 'bg-najmOrange/10' : 'bg-najmPurple/10'
                            }`}>قاعة {s.room}</span>
                          <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-all transform translate-y-1 group-hover:translate-y-0">
                            <button onClick={() => handleOpenEdit(s)} className="p-1.5 bg-white shadow-sm hover:bg-gray-50 rounded-lg border border-gray-200 text-gray-600 transition-colors"><Edit2 size={12} /></button>
                            <button onClick={() => setDeleteConfirmId(s.id)} className="p-1.5 bg-danger shadow-sm hover:bg-danger/80 rounded-lg text-white transition-colors"><Trash2 size={12} /></button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-col h-full relative z-10">
                          <h4 className="text-base font-black leading-tight line-clamp-2">{s.subject_name}</h4>

                          <div className="mt-2 space-y-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600">
                              <User size={12} className="shrink-0 opacity-40" />
                              <span className="truncate">{s.teacher?.full_name || 'غير محدد'}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] font-black text-gray-400">
                              <BookOpen size={12} className="shrink-0 opacity-40" />
                              <span className="truncate uppercase">{s.registration_type === 'SUPPORT_LESSONS' ? `${s.phase} • ${s.school_year}` : `مستوى ${s.level}`}</span>
                            </div>
                          </div>

                          <div className="mt-auto flex items-center justify-between pt-2 border-t border-gray-100">
                            <div className="flex items-center gap-1.5 text-[11px] font-black text-gray-500">
                              <Clock size={12} className="opacity-40" />
                              <span>{s.start_time} - {s.end_time}</span>
                            </div>
                            <span className="bg-white px-2 py-0.5 rounded-lg text-[9px] font-black border border-gray-100">{s.duration}س</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Single-Step Form Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">

            <div className={`p-8 text-white flex items-center justify-between ${form.registration_type === 'CONVERSATION' ? 'bg-najmOrange' : 'bg-najmPurple'}`}>
              <div className="flex items-center gap-4">
                <Calendar size={28} />
                <h2 className="text-2xl font-black">{editingId ? 'تعديل الحصة' : 'إضافة حصة جديدة'}</h2>
              </div>
              <button onClick={() => setShowModal(false)} className="hover:bg-white/10 p-2 rounded-xl"><X size={28} /></button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar">
              {error && (
                <div className="p-4 bg-danger/10 border border-danger/20 rounded-2xl text-danger text-sm font-bold flex items-center gap-3 animate-in shake-x">
                  <AlertTriangle size={20} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-6">
                {/* Fixed Type based on current page */}
                <div className="col-span-2 space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase px-1">نوع البرنامج</label>
                  <div className="px-5 py-4 bg-gray-50 rounded-2xl font-bold text-gray-700 border border-gray-100">
                    {form.registration_type === 'SUPPORT_LESSONS' ? 'دروس دعم وتقوية' : 'محادثة لغات'}
                  </div>
                </div>

                {form.registration_type === 'SUPPORT_LESSONS' ? (
                  <>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 uppercase px-1">الطور التعليمي</label>
                      <div className="px-5 py-4 bg-gray-50 rounded-2xl font-bold text-gray-700 border border-gray-100">
                        {form.phase === 'PRIMARY' ? 'ابتدائي' : form.phase === 'MIDDLE' ? 'متوسط' : 'ثانوي'}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-black text-gray-400 uppercase px-1">السنة الدراسية</label>
                      <select required value={form.school_year} onChange={e => setForm({ ...form, school_year: e.target.value })} className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 font-bold focus:ring-2 focus:ring-najmPurple/20 outline-none">
                        {ACADEMIC_MAP[form.phase || 'PRIMARY'].map(y => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>
                  </>
                ) : (
                  <div className="col-span-2 space-y-2">
                    <label className="text-xs font-black text-gray-400 uppercase px-1">المستوى</label>
                    <div className="flex gap-2">
                      {['A1', 'A2', 'B1', 'B2', 'C1'].map(l => (
                        <button key={l} type="button" onClick={() => setForm({ ...form, level: l as Level })} className={`flex-1 py-3 rounded-xl font-black text-sm border-2 transition-all ${form.level === l ? 'bg-najmOrange text-white border-najmOrange' : 'bg-white border-gray-100 text-gray-400'}`}>{l}</button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase px-1">المادة</label>
                  <select value={form.subject_name} onChange={e => setForm({ ...form, subject_name: e.target.value, teacher_id: '' })} className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 font-bold focus:ring-2 outline-none">
                    {(form.registration_type === 'SUPPORT_LESSONS' ? (form.phase ? PHASE_SUBJECTS[form.phase] : SUPPORT_SUBJECTS) : CONVERSATION_LANGUAGES).map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase px-1">الأستاذ</label>
                  <select required value={form.teacher_id} onChange={e => setForm({ ...form, teacher_id: e.target.value })} className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 font-bold focus:ring-2 outline-none">
                    <option value="">اختر الأستاذ...</option>
                    {suggestedTeachers.map(t => (
                      <option key={t.id} value={t.id} disabled={t.isConflict}>
                        {t.full_name} {t.isConflict ? '⚠️ مشغول' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase px-1">اليوم</label>
                  <select value={form.day} onChange={e => setForm({ ...form, day: e.target.value })} className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 font-bold outline-none">
                    {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase px-1">وقت البدء</label>
                  <input type="time" step="1800" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 font-bold outline-none" />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase px-1">المدة</label>
                  <select value={form.duration} onChange={e => setForm({ ...form, duration: Number(e.target.value) })} className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 font-bold outline-none">
                    {DURATIONS.map(d => <option key={d} value={d}>{d} ساعة</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-400 uppercase px-1">رقم القاعة</label>
                  <select value={form.room} onChange={e => setForm({ ...form, room: e.target.value })} className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 font-bold outline-none">
                    {ROOMS.map(r => <option key={r} value={r}>قاعة {r}</option>)}
                  </select>
                </div>
              </div>

              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl text-white ${form.registration_type === 'CONVERSATION' ? 'bg-najmOrange' : 'bg-najmPurple'}`}><Clock size={20} /></div>
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase">وقت النهاية</span>
                    <p className="text-xl font-black text-gray-800">{calculatedEndTime}</p>
                  </div>
                </div>
                <div className={`px-4 py-1.5 rounded-full text-[10px] font-black flex items-center gap-2 ${error ? 'bg-danger/10 text-danger' : 'bg-success/10 text-success'}`}>
                  {error ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />} {error ? 'يوجد تعارض' : 'التوقيت متاح'}
                </div>
              </div>
            </form>

            <div className="p-8 bg-gray-50 border-t flex gap-4">
              <button onClick={() => setShowModal(false)} className="flex-1 py-4 bg-white border border-gray-200 text-gray-500 rounded-2xl font-black hover:bg-gray-100 transition-all">إلغاء</button>
              <button
                onClick={handleSave}
                disabled={saving || !!error}
                className={`flex-[2] py-4 text-white rounded-2xl font-black shadow-lg transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 ${form.registration_type === 'CONVERSATION' ? 'bg-najmOrange shadow-najmOrange/20' : 'bg-najmPurple shadow-najmPurple/20'}`}
              >
                {saving ? 'جاري الحفظ...' : 'حفظ الحصة'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="bg-white w-full max-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-8 text-center space-y-6">
              <div className="w-20 h-20 bg-danger/10 text-danger rounded-full flex items-center justify-center mx-auto animate-bounce"><Trash2 size={40} /></div>
              <div><h3 className="text-2xl font-black text-gray-800">حذف الحصة؟</h3><p className="text-gray-500 mt-2 font-bold leading-relaxed">سيتم إزالة هذا التوقيت من الجدول نهائياً.</p></div>
              <div className="flex gap-4 pt-2">
                <button onClick={() => setDeleteConfirmId(null)} className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black">إلغاء</button>
                <button onClick={handleDelete} className="flex-1 py-4 bg-danger text-white rounded-2xl font-black shadow-xl shadow-danger/30">تأكيد الحذف</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchedulePage;
