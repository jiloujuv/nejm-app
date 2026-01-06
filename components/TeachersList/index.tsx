
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Plus,
  Phone,
  BookOpen,
  User,
  X,
  Save,
  Trash2,
  Edit2,
  AlertTriangle,
  Info,
  Calendar,
  Activity
} from 'lucide-react';
import { getTeachers, createTeacher, updateTeacher, deleteTeacher, getTeacherWeeklyLoad } from '../../services/supabaseServices';
import { Teacher, Phase, SUPPORT_SUBJECTS, ACADEMIC_MAP, CONVERSATION_LANGUAGES, Language } from '../../types';

const TeachersList: React.FC = () => {
  const navigate = useNavigate();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherLoads, setTeacherLoads] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [formData, setFormData] = useState<Omit<Teacher, 'id'>>({
    full_name: '',
    phone: '',
    expertise_subjects: [],
    expertise_phases: [],
    expertise_years: [],
    expertise_languages: [],
    max_weekly_hours: 30
  });

  const fetchTeachers = async () => {
    setLoading(true);
    const data = await getTeachers();
    setTeachers(data);

    // Fetch loads for each teacher
    const loads: Record<string, number> = {};
    for (const t of data) {
      loads[t.id] = await getTeacherWeeklyLoad(t.id);
    }
    setTeacherLoads(loads);
    setLoading(false);
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const toggleExpertise = (field: keyof typeof formData, value: any) => {
    const current = formData[field] as any[];
    if (Array.isArray(current)) {
      if (current.includes(value)) {
        setFormData({ ...formData, [field]: current.filter(v => v !== value) });
      } else {
        setFormData({ ...formData, [field]: [...current, value] });
      }
    }
  };

  const handleOpenEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormData({
      full_name: teacher.full_name,
      phone: teacher.phone,
      expertise_subjects: teacher.expertise_subjects,
      expertise_phases: teacher.expertise_phases,
      expertise_years: teacher.expertise_years,
      expertise_languages: teacher.expertise_languages,
      max_weekly_hours: teacher.max_weekly_hours || 30
    });
    setShowAdd(true);
  };

  const handleCloseModal = () => {
    setShowAdd(false);
    setEditingTeacher(null);
    setFormData({
      full_name: '',
      phone: '',
      expertise_subjects: [],
      expertise_phases: [],
      expertise_years: [],
      expertise_languages: [],
      max_weekly_hours: 30
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("TeachersList: Form submitted", formData);

    if (formData.full_name && formData.phone) {
      if (editingTeacher) {
        console.log("TeachersList: Updating existing teacher", editingTeacher.id);
        const success = await updateTeacher(editingTeacher.id, formData);
        if (success) {
          alert('تم تحديث بيانات الأستاذ بنجاح');
          handleCloseModal();
          fetchTeachers();
        } else {
          alert('فشل تحديث بيانات الأستاذ. تحقق من الاتصال أو الصلاحيات.');
        }
      } else {
        console.log("TeachersList: Creating new teacher");
        const result = await createTeacher(formData);
        if (result.success) {
          alert('تمت إضافة الأستاذ بنجاح');
          handleCloseModal();
          fetchTeachers();
        } else {
          alert(`فشل إضافة الأستاذ: ${result.error}`);
        }
      }
    } else {
      console.warn("TeachersList: Name or phone missing");
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirmId) return;
    const success = await deleteTeacher(deleteConfirmId);
    if (success) {
      setTeachers(prev => prev.filter(t => t.id !== deleteConfirmId));
      setDeleteConfirmId(null);
    } else {
      alert('حدث خطأ أثناء حذف الأستاذ');
    }
  };

  const selectedTeacherForDelete = teachers.find(t => t.id === deleteConfirmId);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-800">إدارة الأساتذة</h1>
          <p className="text-gray-500">تخصيص مجالات الخبرة ومتابعة أحمال العمل</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="px-6 py-3 bg-najmPurple text-white rounded-xl shadow-lg flex items-center gap-2 font-bold hover:bg-najmPurple/90 transition-all">
          <Plus size={18} /> إضافة أستاذ جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-20 text-gray-400 font-bold animate-pulse">جاري تحميل قائمة الأساتذة...</div>
        ) : teachers.length === 0 ? (
          <div className="col-span-full py-20 text-center text-gray-400 font-bold bg-white rounded-3xl border border-dashed">
            لا يوجد أساتذة مسجلين حالياً
          </div>
        ) : teachers.map((teacher) => {
          const load = teacherLoads[teacher.id] || 0;
          const max = teacher.max_weekly_hours || 30;
          const isOverloaded = load >= max * 0.8;

          return (
            <div key={teacher.id} className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-gray-100 group hover:border-najmPurple/30 transition-all relative overflow-hidden flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-najmPurple/10 text-najmPurple flex items-center justify-center text-xl font-bold shadow-sm group-hover:bg-najmPurple group-hover:text-white transition-colors">
                    {teacher.full_name[0]}
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-gray-800">{teacher.full_name}</h3>
                    <p className="text-xs text-gray-400 font-bold">{teacher.phone}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => handleOpenEdit(teacher)} className="p-2 text-gray-400 hover:text-najmPurple hover:bg-najmPurple/5 rounded-xl transition-all" title="تعديل">
                    <Edit2 size={18} />
                  </button>
                  <button onClick={() => setDeleteConfirmId(teacher.id)} className="p-2 text-gray-300 hover:text-danger hover:bg-danger/5 rounded-xl transition-all" title="حذف">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1 text-[10px] font-black uppercase tracking-wider text-gray-400">
                    <span>الحمل الأسبوعي</span>
                    <span className={isOverloaded ? 'text-danger' : 'text-success'}>{load} / {max} س</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full transition-all ${isOverloaded ? 'bg-danger' : 'bg-success'}`} style={{ width: `${Math.min((load / max) * 100, 100)}%` }}></div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1">
                  {teacher.expertise_subjects.slice(0, 3).map(s => <span key={s} className="px-2 py-0.5 bg-najmPurple/5 text-najmPurple text-[9px] font-black rounded-lg border border-najmPurple/10">{s}</span>)}
                  {teacher.expertise_languages.slice(0, 2).map(l => <span key={l} className="px-2 py-0.5 bg-najmOrange/5 text-najmOrange text-[9px] font-black rounded-lg border border-najmOrange/10">{l}</span>)}
                  {(teacher.expertise_subjects.length > 3 || teacher.expertise_languages.length > 2) && <span className="text-[8px] font-bold text-gray-300 flex items-center">+ المزيد</span>}
                </div>
              </div>

              <div className="pt-6 mt-6 border-t border-gray-50 flex items-center justify-between gap-4">
                <button
                  onClick={() => navigate(`/teacher-schedule/${teacher.id}`)}
                  className="flex-1 py-3 bg-gray-50 text-najmPurple text-[10px] font-black rounded-xl hover:bg-najmPurple hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  <Calendar size={14} /> عرض الجدول
                </button>
                <div className="p-2 bg-gray-50 rounded-lg text-gray-400" title="معلومات الطور">
                  <Info size={14} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="bg-najmPurple p-6 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-xl">
                  {editingTeacher ? <Edit2 size={24} /> : <User size={24} />}
                </div>
                <h2 className="text-xl font-black">{editingTeacher ? 'تعديل بيانات الأستاذ' : 'إضافة أستاذ جديد'}</h2>
              </div>
              <button onClick={handleCloseModal} className="hover:bg-white/10 p-2 rounded-xl transition-colors"><X size={24} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-black text-gray-600">الاسم الكامل</label>
                  <input required value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none" placeholder="أ. فلان بن فلان" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-black text-gray-600">رقم الهاتف</label>
                  <input required value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none text-left" dir="ltr" placeholder="05/06/07..." />
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="text-sm font-black text-gray-600">الحد الأقصى للساعات الأسبوعية</label>
                  <input type="number" min="1" max="100" value={formData.max_weekly_hours} onChange={e => setFormData({ ...formData, max_weekly_hours: Number(e.target.value) })} className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-najmPurple/10 outline-none" />
                </div>
              </div>

              <div className="space-y-4">
                <p className="text-sm font-black text-najmPurple border-b border-najmPurple/10 pb-2">تحديد مجالات الخبرة (تستخدم في الفلترة الذكية)</p>

                <div className="space-y-3">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">الأطوار التعليمية</label>
                  <div className="flex flex-wrap gap-2">
                    {['PRIMARY', 'MIDDLE', 'SECONDARY'].map((p) => (
                      <button key={p} type="button" onClick={() => toggleExpertise('expertise_phases', p)} className={`px-5 py-2 rounded-xl text-xs font-black border-2 transition-all ${formData.expertise_phases.includes(p as Phase) ? 'bg-najmPurple border-najmPurple text-white shadow-md' : 'bg-white text-gray-400 border-gray-100 hover:border-najmPurple/20'}`}>
                        {p === 'PRIMARY' ? 'ابتدائي' : p === 'MIDDLE' ? 'متوسط' : 'ثانوي'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">المواد (دروس الدعم)</label>
                  <div className="flex flex-wrap gap-2">
                    {SUPPORT_SUBJECTS.map((s) => (
                      <button key={s} type="button" onClick={() => toggleExpertise('expertise_subjects', s)} className={`px-5 py-2 rounded-xl text-xs font-black border-2 transition-all ${formData.expertise_subjects.includes(s) ? 'bg-najmPurple border-najmPurple text-white shadow-md' : 'bg-white text-gray-400 border-gray-100 hover:border-najmPurple/20'}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">اللغات (محادثة)</label>
                  <div className="flex flex-wrap gap-2">
                    {CONVERSATION_LANGUAGES.map((l) => (
                      <button key={l} type="button" onClick={() => toggleExpertise('expertise_languages', l)} className={`px-5 py-2 rounded-xl text-xs font-black border-2 transition-all ${formData.expertise_languages.includes(l) ? 'bg-najmOrange border-najmOrange text-white shadow-md' : 'bg-white text-gray-400 border-gray-100 hover:border-najmOrange/20'}`}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-6 flex gap-4">
                <button type="button" onClick={handleCloseModal} className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black transition-all hover:bg-gray-200">إلغاء</button>
                <button type="submit" className="flex-2 px-12 py-4 bg-najmPurple text-white rounded-2xl font-black shadow-xl shadow-najmPurple/20 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all">
                  <Save size={20} /> {editingTeacher ? 'حفظ التغييرات' : 'إضافة الأستاذ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 text-center space-y-6">
              <div className="w-20 h-20 bg-danger/10 text-danger rounded-full flex items-center justify-center mx-auto">
                <AlertTriangle size={40} />
              </div>
              <div>
                <h3 className="text-2xl font-black text-gray-800">تأكيد حذف الأستاذ</h3>
                <p className="text-gray-500 mt-2 font-bold">
                  هل أنت متأكد من حذف <span className="text-danger">"{selectedTeacherForDelete?.full_name}"</span>؟
                </p>
              </div>
              <div className="flex gap-4 pt-2">
                <button onClick={() => setDeleteConfirmId(null)} className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black hover:bg-gray-200 transition-all">إلغاء</button>
                <button onClick={handleDelete} className="flex-1 py-4 bg-danger text-white rounded-2xl font-black shadow-xl shadow-danger/30 hover:scale-105 transition-all">نعم، حذف</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeachersList;
